// Junta arquivos em um .zip sem comprimir (áudio e vídeo já vêm comprimidos).
{
  const tabela = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  const crc = (b) => {
    let c = 0xffffffff;
    for (let i = 0; i < b.length; i++) c = tabela[(c ^ b[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  /** arquivos: [{ nome, blob }] */
  window.fazZip = async (arquivos) => {
    const partes = [], indice = [];
    let pos = 0;
    for (const a of arquivos) {
      const nome = new TextEncoder().encode(a.nome);
      const soma = crc(new Uint8Array(await a.blob.arrayBuffer()));
      const comum = (v, i) => {
        v.setUint16(i, 20, true); v.setUint16(i + 2, 0x0800, true); // nomes em UTF-8
        v.setUint16(i + 4, 0, true); v.setUint16(i + 6, 0, true); v.setUint16(i + 8, 0x21, true);
        v.setUint32(i + 10, soma, true); v.setUint32(i + 14, a.blob.size, true); v.setUint32(i + 18, a.blob.size, true);
        v.setUint16(i + 22, nome.length, true);
      };
      const l = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
      l.setUint32(0, 0x04034b50, true); comum(l, 4);
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); comum(c, 6); c.setUint32(42, pos, true);
      partes.push(l, nome, a.blob);
      indice.push(c, nome);
      pos += 30 + nome.length + a.blob.size;
    }
    const tamanho = indice.reduce((s, x) => s + x.byteLength, 0);
    const f = new DataView(new ArrayBuffer(22));
    f.setUint32(0, 0x06054b50, true); f.setUint16(8, arquivos.length, true); f.setUint16(10, arquivos.length, true);
    f.setUint32(12, tamanho, true); f.setUint32(16, pos, true);
    return new Blob([...partes, ...indice, f], { type: 'application/zip' });
  };
}
