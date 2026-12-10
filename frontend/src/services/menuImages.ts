import type { Producto } from "../types";
import mostritoAlita from "../assets/images/mostrito-alita.png";
import mostritoPierna from "../assets/images/mostrito-pierna.png";
import mostritoEncuentro from "../assets/images/mostrito-encuentro.png";
import mostritoPecho from "../assets/images/mostrito-pecho.png";
import salchipapaHotDog from "../assets/images/salchipapa-hot-dog.png";
import salchipapaHotDogAhumado from "../assets/images/salchipapa-hot-dog-ahumado.png";
import salchiChori from "../assets/images/salchi-chori.png";
import salchiBurguer from "../assets/images/salchi-burguer.png";
import imagenAlitas from "../assets/images/imagen-alitas.jpg";
import imagenPierna from "../assets/images/imagen-pierna.jpg";
import imagenEncuentro from "../assets/images/imagen-encuentro.jpg";
import imagenPecho from "../assets/images/imagen-pecho.jpg";
import imagenChicha from "../assets/images/imagen-chicha.jpeg";
import imagenGaseosa from "../assets/images/imagen-gaseosa.jpeg";

const imageByProductId: Record<number, string> = {
  1: imagenPierna,
  2: imagenEncuentro,
  3: salchipapaHotDog,
  4: salchipapaHotDogAhumado,
  5: mostritoEncuentro,
  6: mostritoPierna,
  7: imagenChicha,
  8: imagenGaseosa,
  9: imagenEncuentro,
  10: salchipapaHotDogAhumado,
  11: mostritoEncuentro,
};

export const FALLBACK_MENU_IMAGE = imagenEncuentro;

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function menuImageFor(product: Producto): string {
  const name = normalize(product.nombreProducto);
  const category = normalize(product.categoria);
  const idFallback = imageByProductId[product.idProducto];

  if (name.includes("mostrito") || category.includes("mostrito")) {
    if (name.includes("alita") || name.includes("ala")) return mostritoAlita;
    if (name.includes("pierna")) return mostritoPierna;
    if (name.includes("pecho")) return mostritoPecho;
    if (name.includes("encuentro")) return mostritoEncuentro;
    return idFallback ?? mostritoEncuentro;
  }

  if (name.includes("salchi") || category.includes("salchipapa")) {
    if (name.includes("chori")) return salchiChori;
    if (name.includes("burguer") || name.includes("burger") || name.includes("hamburguesa")) {
      return salchiBurguer;
    }
    if (name.includes("ahum")) return salchipapaHotDogAhumado;
    return salchipapaHotDog;
  }

  if (name.includes("chicha")) return imagenChicha;
  if (name.includes("gaseosa") || name.includes("cola") || category.includes("bebida")) return imagenGaseosa;
  if (name.includes("alita") || name.includes("ala")) return imagenAlitas;
  if (name.includes("pierna")) return imagenPierna;
  if (name.includes("pecho")) return imagenPecho;
  if (name.includes("encuentro")) return imagenEncuentro;
  if (idFallback) return idFallback;
  if (category.includes("pollo")) return imagenEncuentro;
  if (category.includes("promocion") || name.includes("combo")) return mostritoEncuentro;
  return FALLBACK_MENU_IMAGE;
}

export function fallbackMenuImage(event: React.SyntheticEvent<HTMLImageElement>) {
  const image = event.currentTarget;
  if (image.dataset.fallbackApplied) {
    image.hidden = true;
    return;
  }
  image.dataset.fallbackApplied = "true";
  image.src = FALLBACK_MENU_IMAGE;
}
