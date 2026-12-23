import { useGLTF } from "@react-three/drei";
import { FileLoader } from "three";

/**
 * Télécharge un modèle. Le chargeur de three.js regroupe les demandes d'un même fichier :
 * celle de useGLTF rejoint celle-ci, rien n'est téléchargé deux fois.
 */
export function download(url: string, onProgress: (p: number) => void): Promise<void> {
  const done = new Promise<void>((resolve) => {
    new FileLoader().setResponseType("arraybuffer").load(
      url,
      () => resolve(),
      (e) => {
        if (e.lengthComputable && e.total) onProgress(e.loaded / e.total);
      },
      () => resolve(),
    );
  });
  useGLTF.preload(url);
  return done;
}
