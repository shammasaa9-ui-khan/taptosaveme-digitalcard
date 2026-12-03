import QRCode from "qrcode";

/**
 * Generates a crisp high-contrast purple-and-white QR code SVG string.
 */
export async function generateCardQrSvg(url: string): Promise<string> {
  return QRCode.toString(url, {
    type: "svg",
    margin: 2,
    width: 240,
    color: {
      dark: "#4c1d95",
      light: "#ffffff",
    },
  });
}

/**
 * Generates a PNG data URL suitable for direct download or <img> preview.
 */
export async function generateCardQrDataUrl(url: string): Promise<string> {
  return QRCode.toDataURL(url, {
    margin: 2,
    width: 512,
    color: {
      dark: "#4c1d95",
      light: "#ffffff",
    },
  });
}
