import qrcode from 'qrcode-generator'

export function qrSvg(text) {
  const qr = qrcode(0, 'L')
  qr.addData(text)
  qr.make()
  return qr.createSvgTag(4, 4)
}
