export interface WasmCompExports {
  _zoom(low: number, high: number): [outerZooms: number, midZooms: number];
  _encode_range(
    scratch: bigint,
    scratchIdx: bigint,
    danglingIdx: bigint,
    low: number,
    high: number,
  ): [
    scratch: bigint,
    scratchIdx: bigint,
    danglingIdx: bigint,
    low: number,
    high: number,
    resultCount: bigint,
    result: bigint,
  ];
}

function createDebugImports(): Record<string, (...args: never[]) => unknown> {
  const noop = () => {};
  return {
    log1: noop,
    log2: noop,
    log3: noop,
    log4: noop,
    log5: noop,
    log6: noop,
    log64_1: noop,
    log64_2: noop,
    log64_3: noop,
    log64_4: noop,
    log64_5: noop,
    log64_6: noop,
    random32: () => Math.floor(Math.random() * 0xffffffff),
    nanonow: () => BigInt(Math.round(performance.now() * 1e6)),
  };
}

async function compileWasm(url: URL): Promise<WebAssembly.Module> {
  const response = fetch(url);
  if (typeof WebAssembly.compileStreaming === 'function') {
    return WebAssembly.compileStreaming(response);
  }
  const bytes = await (await response).arrayBuffer();
  return WebAssembly.compile(bytes);
}

/**
 * Loads `wasmcomp.wasm`, automatically linking `utils.wasm` when running
 * against individual build outputs (`lib/`) or instantiating directly when
 * running against the self-contained bundle (`dist/`).
 */
export async function loadWasmComp(
  baseUrl: string | URL = import.meta.url,
): Promise<WasmCompExports> {
  const wasmcompModule = await compileWasm(new URL('./wasmcomp.wasm', baseUrl));
  const requiredImports = WebAssembly.Module.imports(wasmcompModule);

  if (requiredImports.length === 0) {
    const instance = await WebAssembly.instantiate(wasmcompModule);
    return instance.exports as unknown as WasmCompExports;
  }

  const test = createDebugImports();
  const importObject: WebAssembly.Imports = {test};

  if (requiredImports.some(imp => imp.module === 'utils')) {
    const utilsModule = await compileWasm(new URL('./utils.wasm', baseUrl));
    const utilsInstance = await WebAssembly.instantiate(utilsModule, {test});
    importObject.utils = utilsInstance.exports;
  }

  const instance = await WebAssembly.instantiate(wasmcompModule, importObject);
  return instance.exports as unknown as WasmCompExports;
}
