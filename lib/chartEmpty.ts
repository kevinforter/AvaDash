/** Replace a chart's content with a centred "No accidents" note (empty filter result). */
export function showNoData(el: Element | null) {
  if (!el) return;
  el.innerHTML =
    '<div style="display:flex;height:100%;min-height:60px;width:100%;align-items:center;justify-content:center;font-size:13px;color:#9ca3af">No accidents for this filter</div>';
}
