export function localG13NeuralRequested(search:string,hostname:string,dev:boolean) {
  const q=new URLSearchParams(search);
  return dev && (hostname==='127.0.0.1'||hostname==='localhost') &&
    q.getAll('g13NeuralProof').join(',')==='1' &&
    q.getAll('space').join(',')==='lowergf' &&
    q.getAll('unit').join(',')==='g13' &&
    q.getAll('preset').join(',')==='g13_lounge';
}
