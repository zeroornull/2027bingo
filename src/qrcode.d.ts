export {};

declare global {
  var QRCode:
    | {
        toCanvas(
          canvas: HTMLCanvasElement,
          text: string,
          options: {
            errorCorrectionLevel: string;
            margin: number;
            width: number;
            color: { dark: string; light: string };
          },
          callback: (error?: Error | null) => void,
        ): void;
      }
    | undefined;
}
