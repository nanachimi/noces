import { currentSite } from "@noces/core/server";
import { privateImage } from "./manifest";
import { Picture, type PictureProps } from "./picture";

/** A picture of the request's wedding by its path ("gallery/lake.jpg"), from its manifest (server). */
export async function PrivateImage({ file, ...props }: Omit<PictureProps, "image"> & { file: string }) {
  const site = await currentSite();
  return <Picture image={privateImage(site.id, file)} {...props} />;
}
