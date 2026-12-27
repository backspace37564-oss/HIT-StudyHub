package com.hit.babylon;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.channels.Channels;
import java.nio.channels.FileChannel;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HashMap;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/** Pure Java so the exact Android extraction and activation path runs in the offline JDK suite. */
final class CoursePackArchive {
    private static final long MAX = 128L * 1024 * 1024;
    private static final String READER = "assets/course-library/em-161.pdf";

    static final class Item {
        final String path;
        final long size;
        final String sha256;

        Item(String path, long size, String sha256) throws IOException {
            if (!path.matches("assets/course-library/(em|ps)-[0-9]{3}\\.pdf")
                    || size <= 0 || size > MAX || !sha256.matches("[0-9a-f]{64}")) {
                throw new IOException("Invalid PDF inventory entry");
            }
            this.path = path;
            this.size = size;
            this.sha256 = sha256;
        }
    }

    interface Source {
        InputStream open(String path) throws IOException;
    }

    private final File root;
    private final File marker;
    private final String sha256;
    final long size;
    final long expanded;
    private final Map<String, Item> items = new HashMap<>();
    private final Map<String, Long> verified = new HashMap<>();

    CoursePackArchive(File root, String mode, long size, String sha256, long expanded, Iterable<Item> entries)
            throws IOException {
        if (!sha256.matches("[0-9a-f]{64}") || size <= 0 || size > MAX || expanded <= 0 || expanded > MAX) {
            throw new IOException("Invalid PDF archive");
        }
        this.root = root;
        this.sha256 = sha256;
        this.size = size;
        this.expanded = expanded;
        this.marker = owned(root, "active-" + sha256);
        long bytes = 0;
        for (Item entry : entries) {
            if (items.put(entry.path, entry) != null) throw new IOException("Duplicate inventory path");
            bytes += entry.size;
        }
        // A full APK migrates the same 23-file extension as core. Only slim needs the reader PDF.
        boolean slim = "slim".equals(mode);
        if ((!slim && !"core".equals(mode) && !"full".equals(mode)) || bytes != expanded
                || items.size() != (slim ? 24 : 23) || items.containsKey(READER) != slim) {
            throw new IOException("Invalid expanded inventory");
        }
    }

    // Require the exact path below the private root, including its stage name.
    // A prefix check alone would allow a redirect to another installed pack.
    static File owned(File root, String path) throws IOException {
        File target = new File(root, path);
        String expected = root.getCanonicalPath() + File.separator + path.replace('/', File.separatorChar);
        if (!expected.equals(target.getCanonicalPath()) || Files.isSymbolicLink(root.toPath())) {
            throw new IOException("Path outside course pack");
        }
        for (File node = target; !root.equals(node); node = node.getParentFile()) {
            if (node == null || Files.isSymbolicLink(node.toPath())) throw new IOException("Invalid pack path");
        }
        return target;
    }

    private static MessageDigest digest() {
        try {
            return MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException(impossible);
        }
    }

    private static String hex(byte[] bytes) {
        StringBuilder result = new StringBuilder();
        for (byte value : bytes) result.append(Integer.toHexString(256 + (value & 255)).substring(1));
        return result.toString();
    }

    private static void copyVerified(InputStream in, OutputStream out, long size, String expected)
            throws IOException {
        byte[] buffer = new byte[65536];
        long total = 0;
        MessageDigest hash = digest();
        int count;
        while ((count = in.read(buffer)) != -1) {
            if (Thread.currentThread().isInterrupted() || (total += count) > size) {
                throw new IOException("Transfer cancelled or oversized");
            }
            hash.update(buffer, 0, count);
            if (out != null) out.write(buffer, 0, count);
        }
        if (total != size || !hex(hash.digest()).equals(expected)) throw new IOException("SHA-256 mismatch");
    }

    private static void verify(File file, long size, String hash) throws IOException {
        if (!file.isFile() || file.length() != size || Files.isSymbolicLink(file.toPath())) {
            throw new IOException("Invalid local file");
        }
        try (InputStream in = new BufferedInputStream(new FileInputStream(file))) {
            copyVerified(in, null, size, hash);
        }
    }

    boolean registered(String path) { return items.containsKey(path); }

    synchronized InputStream open(String path) throws IOException {
        Item item = items.get(path);
        if (item == null || !owned(root, marker.getName()).isFile() || marker.length() > 100) {
            throw new IOException("Not installed");
        }
        String name = new String(Files.readAllBytes(marker.toPath()), StandardCharsets.US_ASCII);
        if (!name.matches("pack-[a-zA-Z0-9_-]+")) throw new IOException("Bad pointer");
        String relative = name + "/" + path;
        File file = owned(root, relative);
        if (!file.isFile() || file.length() != item.size) throw new IOException("PDF unavailable");
        Long stamp = verified.get(relative);
        if (stamp == null || stamp != file.lastModified()) {
            verify(file, item.size, item.sha256);
            verified.put(relative, file.lastModified());
        }
        return new FileInputStream(file);
    }

    void ensureRoom(boolean copyingBundled) throws IOException {
        if (Files.isSymbolicLink(root.toPath())) throw new IOException("Invalid course pack root");
        Files.createDirectories(root.toPath());
        if (root.getUsableSpace() < expanded + (copyingBundled ? 0 : size) + 1048576) {
            throw new IOException("Insufficient free space");
        }
    }

    void install(File file) throws IOException {
        verify(file, size, sha256);
        try (ZipFile zip = new ZipFile(file)) {
            if (zip.size() != items.size()) throw new IOException("Unexpected entry count");
            // Names come only from the APK's inventory. Never extract arbitrary ZIP entries.
            for (Item item : items.values()) {
                ZipEntry entry = zip.getEntry(item.path);
                if (entry == null || entry.isDirectory() || entry.getSize() != item.size) {
                    throw new IOException("ZIP inventory mismatch");
                }
            }
            importFiles(path -> zip.getInputStream(zip.getEntry(path)));
        }
    }

    void importFiles(Source source) throws IOException {
        ensureRoom(true);
        File stage = Files.createTempDirectory(root.toPath(), "pack-").toFile();
        String prefix = stage.getName() + "/";
        File newMarker = null;
        boolean active = false;
        try {
            Files.createDirectories(owned(root, prefix + "assets/course-library").toPath());
            for (Item item : items.values()) {
                try (InputStream in = source.open(item.path);
                     FileChannel out = FileChannel.open(owned(root, prefix + item.path).toPath(),
                             StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE)) {
                    copyVerified(in, Channels.newOutputStream(out), item.size, item.sha256);
                    out.force(true);
                }
            }
            newMarker = File.createTempFile("activate-", ".tmp", root);
            try (FileOutputStream out = new FileOutputStream(newMarker)) {
                out.write(stage.getName().getBytes(StandardCharsets.US_ASCII));
                out.getFD().sync();
            }
            synchronized (this) {
                Files.move(newMarker.toPath(), marker.toPath(), StandardCopyOption.ATOMIC_MOVE,
                        StandardCopyOption.REPLACE_EXISTING);
                verified.clear();
                active = true;
            }
        } finally {
            if (newMarker != null) newMarker.delete();
            if (!active) {
                for (Item item : items.values()) owned(root, prefix + item.path).delete();
                owned(root, prefix + "assets/course-library").delete();
                owned(root, prefix + "assets").delete();
                stage.delete();
            }
        }
    }
}
