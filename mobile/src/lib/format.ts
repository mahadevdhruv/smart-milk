export const money = (n: number) => `₹${(Math.round(n * 100) / 100).toFixed(2)}`;
export const litres = (n: number) => `${Number((Math.round(n * 100) / 100).toFixed(2))} L`;
export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};
export const monthKey = (d: string) => d.slice(0, 7);
export const uid = () => globalThis.crypto?.randomUUID?.() ?? 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
  const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
});
