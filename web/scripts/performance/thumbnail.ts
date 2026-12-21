// Reproduce the CSS 4:3 object-fit crop, including noncentral focus points.
// The viewer retains the full original, including everything outside this crop.
export function gridCrop(width: number, height: number, position = "50% 50%") {
  const match = /^(\d+)% (\d+)%$/.exec(position);
  if (!match || Number(match[1]) > 100 || Number(match[2]) > 100) throw new Error("Unsupported photo position");
  const unit = Math.floor(Math.min(width / 4, height / 3));
  if (unit < 1) throw new Error("Photo too small to crop");
  return {
    left: Math.round((width - 4 * unit) * Number(match[1]) / 100),
    top: Math.round((height - 3 * unit) * Number(match[2]) / 100),
    width: 4 * unit,
    height: 3 * unit,
  };
}
