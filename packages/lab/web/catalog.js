export { catalog } from './collection/tools/src/generated/catalog.js';
export { loadTool } from './collection/tools/src/generated/loaders.js';
export const fixtures = false;

export async function source(id) {
  const response = await fetch('./source/' + id + '.txt');
  if (!response.ok) throw new Error(response.statusText);
  return response.text();
}
