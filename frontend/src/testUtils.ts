import beautify from "js-beautify";

export const formatHtmlForAssertion = (element: Element): string => {
  const clone = document.importNode(element, true);
  clone
    .querySelectorAll("svg")
    .forEach((svg) =>
      svg.replaceWith(document.createElementNS(svg.namespaceURI, "svg")),
    );
  return beautify.html(clone.outerHTML, { indent_size: 2, inline: ["rt"] });
};
