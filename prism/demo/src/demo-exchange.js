const path = '/api/demo/owner-requests';

async function exchange(requestId, body, part = '', keepalive = false) {
  const url = requestId ? `${path}/${encodeURIComponent(requestId)}${part}` : path + part;
  const options = body ? { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive } : {};
  const response = await fetch(url, options);
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? 'The local demo inbox is unavailable.');
  return result;
}

export const listDemoRequests = () => exchange();
export const loadInvestigationQueue = () => exchange(undefined, undefined, '?view=queue');
export const openDemoRequest = id => exchange(id);
export const sendDemoRequest = request => exchange(undefined, request);
export const sendDemoReply = (id, reply) => exchange(id, reply);
export const actOnDemoRequest = (id, payload) => exchange(id, payload, '/action');
export const saveDemoView = (id, payload) => exchange(id, payload, '/view', true);

export function watchDemoCase(id, receive, status) {
  const stream = new EventSource(`${path}/${encodeURIComponent(id)}/events`);
  stream.addEventListener('case', event => receive(JSON.parse(event.data)));
  stream.addEventListener('unavailable', () => {
    stream.close();
    status('This request is unavailable on the local demo server.');
  });
  stream.onopen = () => status('');
  stream.onerror = () => status('Reconnecting to the local inbox…');
  return () => stream.close();
}
