class RecitationTap extends AudioWorkletProcessor {
  constructor() {
    super();
    this.capacity = Math.ceil(sampleRate * 0.12 / 128) * 128;
    this.chunk = new Float32Array(this.capacity);
    this.offset = 0;
  }

  process(inputs) {
    const samples = inputs[0]?.[0];
    if (!samples) return true;

    let written = 0;
    while (written < samples.length) {
      const size = Math.min(this.capacity - this.offset, samples.length - written);
      this.chunk.set(samples.subarray(written, written + size), this.offset);
      this.offset += size;
      written += size;
      if (this.offset === this.capacity) {
        this.port.postMessage(this.chunk, [this.chunk.buffer]);
        this.chunk = new Float32Array(this.capacity);
        this.offset = 0;
      }
    }
    return true;
  }
}
registerProcessor("recitation-tap", RecitationTap);
