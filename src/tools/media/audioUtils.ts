export function encodeAudioBufferToWav(
  buffer: AudioBuffer,
  startSample = 0,
  endSample = buffer.length
): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = Math.max(1, endSample - startSample);
  const dataLength = length * numChannels * 2;
  const ab = new ArrayBuffer(44 + dataLength);
  const view = new DataView(ab);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let i = startSample; i < endSample; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i] || 0));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function cloneAudioBuffer(ctx: BaseAudioContext, src: AudioBuffer, newLength?: number, newChannels?: number): AudioBuffer {
  const channels = newChannels ?? src.numberOfChannels;
  const length = newLength ?? src.length;
  return ctx.createBuffer(channels, Math.max(1, length), src.sampleRate);
}

export function computePeakAndRmsDb(buffer: AudioBuffer): { peakDb: number; rmsDb: number } {
  let peak = 0;
  let sumSq = 0;
  let count = 0;
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < data.length; i++) {
      const v = Math.abs(data[i]);
      if (v > peak) peak = v;
      sumSq += data[i] * data[i];
      count++;
    }
  }
  const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
  const peakDb = peak > 0 ? 20 * Math.log10(peak) : -Infinity;
  const rmsDb = rms > 0 ? 20 * Math.log10(rms) : -Infinity;
  return { peakDb, rmsDb };
}

/**
 * Simple overlap-add granular time-stretcher (changes tempo without changing pitch).
 */
export function timeStretchBuffer(ctx: BaseAudioContext, src: AudioBuffer, tempo: number): AudioBuffer {
  const clamped = Math.max(0.5, Math.min(2.0, tempo));
  const outLen = Math.max(1, Math.floor(src.length / clamped));
  const out = ctx.createBuffer(src.numberOfChannels, outLen, src.sampleRate);
  const winSize = 2048;
  const halfWin = winSize / 2;

  for (let ch = 0; ch < src.numberOfChannels; ch++) {
    const inp = src.getChannelData(ch);
    const dst = out.getChannelData(ch);
    const norm = new Float32Array(outLen);

    let outPos = 0;
    let inPos = 0;
    while (outPos + winSize < outLen && Math.floor(inPos) + winSize < src.length) {
      const i0 = Math.floor(inPos);
      for (let i = 0; i < winSize; i++) {
        const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (winSize - 1)));
        dst[outPos + i] += inp[i0 + i] * w;
        norm[outPos + i] += w;
      }
      outPos += halfWin;
      inPos += halfWin * clamped;
    }
    for (let i = 0; i < outLen; i++) {
      if (norm[i] > 1e-4) dst[i] /= norm[i];
    }
  }
  return out;
}
