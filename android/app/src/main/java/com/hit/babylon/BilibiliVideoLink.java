package com.hit.babylon;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

final class BilibiliVideoLink {
    private static final Pattern VIDEO_PATH =
            Pattern.compile("^/video/(BV[A-Za-z0-9]{10})/?$");
    private static final Pattern UNSIGNED_DECIMAL = Pattern.compile("^\\d{1,9}$");

    private BilibiliVideoLink() {
    }

    /**
     * Converts a verified Bilibili video URL to the app's native route.
     *
     * Bilibili's web p parameter is one-based, while its app page parameter is
     * zero-based. start_progress is expressed in milliseconds.
     */
    static String toNativeUri(String webUrl) {
        if (webUrl == null) return null;

        final URI uri;
        try {
            uri = new URI(webUrl);
        } catch (URISyntaxException invalid) {
            return null;
        }

        if (!"https".equalsIgnoreCase(uri.getScheme())
                || !"www.bilibili.com".equalsIgnoreCase(uri.getHost())
                || uri.getUserInfo() != null
                || (uri.getPort() != -1 && uri.getPort() != 443)
                || uri.getPath() == null) {
            return null;
        }

        Matcher matcher = VIDEO_PATH.matcher(uri.getPath());
        if (!matcher.matches()) return null;

        int page = queryInteger(uri.getRawQuery(), "p", 1);
        int startSeconds = queryInteger(uri.getRawQuery(), "t", 0);
        if (page < 1 || startSeconds < 0) return null;

        long startMillis = startSeconds * 1000L;
        return "bilibili://video/" + matcher.group(1)
                + "?page=" + (page - 1)
                + "&start_progress=" + startMillis;
    }

    private static int queryInteger(String query, String key, int fallback) {
        if (query == null || query.isEmpty()) return fallback;
        for (String part : query.split("&", -1)) {
            int separator = part.indexOf('=');
            if (separator <= 0 || !key.equals(part.substring(0, separator))) continue;
            String value = part.substring(separator + 1);
            if (!UNSIGNED_DECIMAL.matcher(value).matches()) return -1;
            try {
                return Integer.parseInt(value);
            } catch (NumberFormatException invalid) {
                return -1;
            }
        }
        return fallback;
    }
}
