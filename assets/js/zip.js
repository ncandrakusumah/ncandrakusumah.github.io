/*
 * Penulis ZIP kecil tanpa kompresi (metode "store"). Gambar dan font sudah terkompresi,
 * jadi library kompresi tidak akan banyak mengecilkan hasilnya.
 */
(function (UPB) {
  'use strict';

  const TABLE = new Uint32Array(256).map(function (_, n) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i += 1) c = TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  /* fields: [ukuranByte, nilai], ditulis little-endian sesuai format ZIP. */
  function record(fields) {
    const size = fields.reduce(function (sum, field) { return sum + field[0]; }, 0);
    const view = new DataView(new ArrayBuffer(size));
    let at = 0;
    fields.forEach(function (field) {
      if (field[0] === 2) view.setUint16(at, field[1], true);
      else view.setUint32(at, field[1], true);
      at += field[0];
    });
    return view.buffer;
  }

  /* files: [{ name, data: Blob }]. Nama memakai "/" sebagai pemisah folder. */
  async function create(files) {
    const now = new Date();
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const body = [];
    const directory = [];
    let offset = 0;
    let directorySize = 0;

    for (const file of files) {
      const name = new TextEncoder().encode(file.name);
      const bytes = new Uint8Array(await file.data.arrayBuffer());
      // versi 2.0, nama UTF-8, tanpa kompresi, waktu, tanggal, CRC, ukuran, ukuran, panjang nama, tanpa ekstra
      const shared = [[2, 20], [2, 0x0800], [2, 0], [2, time], [2, date], [4, crc32(bytes)], [4, bytes.length], [4, bytes.length], [2, name.length], [2, 0]];
      const header = record([[4, 0x04034B50]].concat(shared));
      body.push(header, name, bytes);
      const entry = record([[4, 0x02014B50], [2, 20]].concat(shared, [[2, 0], [2, 0], [2, 0], [4, 0], [4, offset]]));
      directory.push(entry, name);
      offset += header.byteLength + name.length + bytes.length;
      directorySize += entry.byteLength + name.length;
    }
    const end = record([[4, 0x06054B50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, directorySize], [4, offset], [2, 0]]);
    return new Blob(body.concat(directory, [end]), { type: 'application/zip' });
  }

  UPB.zip = { create: create };
})(window.UPB);
