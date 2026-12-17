export function html(strings: TemplateStringsArray, ...values: unknown[]): string {
  return strings.reduce((acc, str, i) => acc + str + (values[i] ?? ""), "");
}

export function render(container: HTMLElement, htmlString: string): void {
  container.innerHTML = htmlString;
}