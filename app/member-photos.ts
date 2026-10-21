const photos: Record<string, string> = {
  "adriele": "/membros/adrieli.webp",
  "adrieli": "/membros/adrieli.webp",
  "adriana": "/membros/w10.webp",
  "beatriz dantas": "/membros/w16.webp",
  "beatriz elienay": "/membros/beatriz-elienay.webp",
  "carlos cadu": "/membros/m03.webp",
  "dalva": "/membros/w03.webp",
  "didi": "/membros/w15.webp",
  "douglas": "/membros/m12.webp",
  "edna": "/membros/w12.webp",
  "eric": "/membros/m14.webp",
  "eric rodrigues": "/membros/m14.webp",
  // Retrato individual padronizado para o diretório da mocidade.
  "estela": "/membros/estela.webp",
  "franciel": "/membros/m01.webp",
  "franciele": "/membros/w07.webp",
  "gustavo henrique": "/membros/m06.webp",
  "ingrid": "/membros/w15.webp",
  "isa": "/membros/w04.webp",
  "isabela": "/membros/w04.webp",
  "jeferson": "/membros/m10.webp",
  "jeferson arcanjo": "/membros/m10.webp",
  "jeferson costa": "/membros/jefferson-costa.webp",
  "jefferson arcanjo": "/membros/m10.webp",
  "jefferson costa": "/membros/jefferson-costa.webp",
  "kayque": "/membros/kayque.webp",
  "lucas": "/membros/m08.webp",
  "lucas queiroz": "/membros/m08.webp",
  "matheus": "/membros/m09.webp",
  "mayara": "/membros/w14.webp",
  "mayara comini": "/membros/w14.webp",
  "michele": "/membros/w18.webp",
  "patricia": "/membros/w02.webp",
  "rafael": "/membros/m11.webp",
  "rafael damasceno": "/membros/m11.webp",
  "rebeca": "/membros/w13.webp",
  "rebeca bernado": "/membros/w13.webp",
  "renata frezarien": "/membros/w05.webp",
  "renata frezarine": "/membros/w05.webp",
  "renata nogueira": "/membros/w05.webp",
  "renata matheus": "/membros/w09.webp",
  "thais": "/membros/thais.webp",
  "thais monique": "/membros/thais-monique.webp",
  "victor": "/membros/m07.webp",
  "yasmin didi": "/membros/w08.webp",
  "yasmin gabrielly": "/membros/w11.webp",
  "ygor": "/membros/m13.webp",
};

function normalizeName(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .toLowerCase();
}

export function memberPhoto(name: string) {
  return photos[normalizeName(name)];
}
