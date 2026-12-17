export function html(strings: TemplateStringsArray, ...values: any[]): string {
  return strings.reduce((acc, str, i) => acc + str + (values[i] ?? ""), "");
}

export function render(container: HTMLElement, htmlString: string): void {
  container.innerHTML = htmlString;
}

export function createElement(tag: string, attributes: Record<string, string> = {}, children: (HTMLElement | string)[] = []): HTMLElement {
  const el = document.createElement(tag);
  Object.entries(attributes).forEach(([key, value]) => {
    if (key.startsWith("on") && typeof value === "function") {
      el.addEventListener(key.slice(2).toLowerCase(), value);
    } else {
      el.setAttribute(key, value);
    }
  });
  children.forEach(child => {
    if (typeof child === "string") {
      el.appendChild(document.createTextNode(child));
    } else {
      el.appendChild(child);
    }
  });
  return el;
}