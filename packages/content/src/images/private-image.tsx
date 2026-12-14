import { privateImage } from "./manifest";
import { Picture, type PictureProps } from "./picture";

/** A picture of private/ by its path ("gallery/lake.jpg"), from the manifest (server). */
export function PrivateImage({ file, ...props }: Omit<PictureProps, "image"> & { file: string }) {
  return <Picture image={privateImage(file)} {...props} />;
}
