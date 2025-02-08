class AssertionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AssertionError";
  }
}

export function assert<T>(condition: T, msg: string = ""): asserts condition {
  if (!condition) {
    throw new AssertionError(msg);
  }
}
