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

const pwd = 'Fnii@123'
const expectedPrefix = 'upBvSTDZZZNXxWMBM7PNvsVeegymJ0P4mU7DEW'
const pub = forge.pki.publicKeyFromPem(publicKeyPem)
const bytes = forge.util.createBuffer(pwd, 'utf8').getBytes()

const schemes = [
  ['PKCS1', 'RSAES-PKCS1-V1_5', null],
  ['OAEP sha256+sha256', 'RSA-OAEP', { md: forge.md.sha256.create(), mgf1: { md: forge.md.sha256.create() } }],
  ['OAEP sha256+sha1', 'RSA-OAEP', { md: forge.md.sha256.create(), mgf1: { md: forge.md.sha1.create() } }],
  ['OAEP sha1+sha1', 'RSA-OAEP', { md: forge.md.sha1.create(), mgf1: { md: forge.md.sha1.create() } }],
  ['encodeUtf8+OAEP sha256+sha256', 'RSA-OAEP', { md: forge.md.sha256.create(), mgf1: { md: forge.md.sha256.create() }, useEncodeUtf8: true }],
]

for (const [name, scheme, opts] of schemes) {
  const input = opts?.useEncodeUtf8 ? forge.util.encodeUtf8(pwd) : bytes
  const enc = pub.encrypt(input, scheme, opts)
  const b64 = forge.util.encode64(enc)
  const match = b64.startsWith(expectedPrefix) ? 'MATCH!' : 'no'
  console.log(name, '=>', b64.slice(0, 80), match)
}
