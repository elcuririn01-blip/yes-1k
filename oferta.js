window.OFERTA = {
  preco: "29,90",
  precoDe: "197",
  checkout: "",
  pixelId: ""
};
if (window.OFERTA.pixelId) {
  window.pixelId = window.OFERTA.pixelId;
  for (const src of ["utms/latest.js","pixel/pixel.js"]) {
    const script = document.createElement("script");
    script.src = "https://cdn.utmify.com.br/scripts/" + src;
    if(src.startsWith("utms")) {
      script.setAttribute("data-utmify-prevent-xcod-sck","");
      script.setAttribute("data-utmify-prevent-subids","");
    }
    document.head.append(script);
  }
}
