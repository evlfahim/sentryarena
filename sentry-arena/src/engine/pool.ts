/** Object pool for efficient entity reuse. */

export class ObjectPool<T> {
  private pool: T[];
  private factory: () => T;
  private reset: (item: T) => void;

  constructor(factory: () => T, reset: (item: T) => void, initialSize: number = 0) {
    this.pool = [];
    this.factory = factory;
    this.reset = reset;
    for (let i = 0; i < initialSize; i++) {
      this.pool.push(factory());
    }
  }

  /** Get an object from the pool, creating one if empty. */
  acquire(): T {
    if (this.pool.length > 0) {
      return this.pool.pop()!;
    }
    return this.factory();
  }

  /** Return an object to the pool. */
  release(item: T): void {
    this.reset(item);
    this.pool.push(item);
  }

  /** Get all active objects. */
  getActive(): T[] {
    return this.pool;
  }

  /** Get the number of objects in the pool. */
  size(): number {
    return this.pool.length;
  }
}
