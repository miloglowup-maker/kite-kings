// the listening brain: turns a few seconds of speech into words, on this computer only
let R = null, S = null, M = null;
self.onmessage = async e => { const d = e.data; try {
  if (d.k === 'load') { importScripts(d.js); M = { wasmBinary: d.wasm, print() { }, printErr() { }, locateFile: f => f }; await Module(M); for (const n in d.files) M.FS.writeFile('/' + n, new Uint8Array(d.files[n])); R = SHERPA_ASR.createOnlineRecognizer(M, { featConfig: { sampleRate: 16000, featureDim: 80 }, modelConfig: { transducer: { encoder: '/enc', decoder: '/dec', joiner: '/join' }, tokens: '/tok', numThreads: 1, provider: 'cpu', debug: 0, modelingUnit: '', bpeVocab: '' }, decodingMethod: 'modified_beam_search', maxActivePaths: 4, enableEndpoint: 0 }); self.postMessage({ k: 'ready' }); }
  else if (d.k === 'begin') { if (S) S.free(); S = R.createStream(); S.acceptWaveform(16000, new Float32Array(3200)); }
  else if (d.k === 'pcm' && S) { S.acceptWaveform(16000, d.a); while (R.isReady(S)) R.decode(S); }
  else if (d.k === 'end' && S) { S.acceptWaveform(16000, new Float32Array(9600)); S.inputFinished(); while (R.isReady(S)) R.decode(S); const t = R.getResult(S).text; S.free(); S = null; self.postMessage({ k: 'text', t, id: d.id }); }
} catch (x) { self.postMessage({ k: 'bad', t: String(x && x.message || x), on: d.k }); } };
