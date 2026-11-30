export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const heightAt = (x, z) => .65 * Math.sin(x * .13) * Math.cos(z * .12) + .45 * Math.sin(z * .15);
