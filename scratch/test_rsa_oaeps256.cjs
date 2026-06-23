const forge = require('node-forge')

const publicKeyPem = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAyRbDyHoETNxqsV60QGmT
y2YU4snOlrmRQ4ttbQTmUcr0j8DlGAyUs4jN/ZcN2gFNUCGRP3/RzfcrX2lEyL3D
ydTjuO0bZs2w5cKJyCHoKcbRXKp2xUETdXjBCeZeR8JQAbMxGbBJ8cJIRlYrYppE
dd/9OJo40jUCTd+fRQrCncC562z/EIp1VEe6fTfRIVnmH7zWJLUqK93+Bv3UBhK7
A1SIdxUW07lMrkyFBJ9h4kH3XNT3g0yxIQeNxl4moyrIAxH24IaKF+oxm/e6GhWb
fNADy53VO3GjzcBJKmQnV490L/K7icyXnze0eDPEYFj8jdSyrT5AioVJFCpR1zLm
3QIDAQAB
-----END PUBLIC KEY-----`

const keypair = forge.pki.rsa.generateKeyPair({ bits: 2048 })
const pub = forge.pki.publicKeyFromPem(publicKeyPem)
const priv = keypair.privateKey
const pwd = 'Fnii@123'
const bytes = forge.util.createBuffer(pwd, 'utf8').getBytes()

const schemes = [
  ['sha256+sha256', { md: forge.md.sha256.create(), mgf1: { md: forge.md.sha256.create() } }],
  ['sha256+sha1', { md: forge.md.sha256.create(), mgf1: { md: forge.md.sha1.create() } }],
]

for (const [name, opts] of schemes) {
  const enc = pub.encrypt(bytes, 'RSA-OAEP', opts)
  try {
    const dec = priv.decrypt(enc, 'RSA-OAEP', opts)
    console.log(name, 'self-decrypt with wrong key:', 'padding ok but key mismatch expected')
  } catch (e) {
    console.log(name, 'cross-key decrypt error (expected)')
  }
}

// round-trip with generated keypair
const pub2 = keypair.publicKey
for (const [name, opts] of schemes) {
  const enc = pub2.encrypt(bytes, 'RSA-OAEP', opts)
  const dec = keypair.privateKey.decrypt(enc, 'RSA-OAEP', opts)
  const out = forge.util.decodeUtf8(dec)
  console.log(name, 'roundtrip =>', JSON.stringify(out), out === pwd ? 'OK' : 'FAIL')
}
