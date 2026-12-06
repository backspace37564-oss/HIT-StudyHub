export function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

let toastTimer = null;
export function renderSteps(steps) {
  return `<ol class="study-steps">${steps.map(step => `<li>${escHtml(step)}</li>`).join('')}</ol>`;
}

export function renderChapterGuide(panel, guide, figures, { openLightbox, renderMath, examFocus }) {
  panel.hidden = !guide;
  if (!guide) {
    panel.replaceChildren();
    return;
  }

  panel.innerHTML = `
    <div class="guide-header">
      <h3 class="oe-subhead">题型与解题路线</h3>
      <p>${escHtml(guide.focus)}</p>
      ${examFocus ? `<p><strong>期末题提示</strong> ${escHtml(examFocus)}</p>` : ''}
    </div>
    <div class="guide-workflows">
      ${(guide.workflows || []).map(workflow => `
        <details class="guide-workflow">
          <summary>${escHtml(workflow.title)}</summary>
          ${renderSteps(workflow.steps)}
          ${workflow.pitfall ? `<p class="kp-pitfall"><strong>易错点</strong> ${escHtml(workflow.pitfall)}</p>` : ''}
        </details>
      `).join('')}
    </div>
    ${figures.length ? `
      <details class="guide-figures">
        <summary>原图对照</summary>
        <div class="guide-figure-grid">
          ${figures.map(figure => `
            <figure>
              <button type="button" class="guide-figure-button" aria-label="放大${escHtml(figure.title)}"
                      data-zoom-src="${figure.src}" data-zoom-cap="${escHtml(figure.title)}">
                <img src="${figure.src}" alt="${escHtml(figure.title)}" loading="lazy">
              </button>
              <figcaption>${escHtml(figure.credit)}</figcaption>
            </figure>
          `).join('')}
        </div>
      </details>
    ` : ''}
    ${guide.sources?.length ? `<p class="guide-source">${guide.sources.map(escHtml).join('　·　')}</p>` : ''}
  `;
  panel.querySelectorAll('.guide-figure-button').forEach(btn => {
    btn.addEventListener('click', () => openLightbox(btn.dataset.zoomSrc, btn.dataset.zoomCap));
  });
  renderMath(panel);
}

