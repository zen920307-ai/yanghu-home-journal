window.floorPlan = (selected, mode, interactive) => {
  const back =
    mode === 'source'
      ? '<image width="1358" height="1400" href="assets/bay-source.webp"/>'
      : window.bayDrawing;
  const hit = interactive
    ? ROOMS.map(
        (r) =>
          `<path d="${r.path}" tabindex="0" role="button" data-room="${r.id}" class="hit-zone" aria-label="${r.name}预算" aria-pressed="${selected === r.id}"/>`,
      ).join('')
    : '';
  return `<svg class="floor-svg" viewBox="195 370 980 846" xmlns="http://www.w3.org/2000/svg">${back}${hit}</svg>`;
};
