import { vi } from 'vitest';

type PermissionState = 'granted' | 'denied' | 'prompt';

class MemoryFileHandle {
  readonly kind = 'file';
  readonly name: string;
  private content = '';

  constructor(name: string) {
    this.name = name;
  }

  async getFile(): Promise<File> {
    const content = this.content;
    return {
      name: this.name,
      async text() {
        return content;
      },
    } as File;
  }

  async createWritable(): Promise<{ write: (payload: string) => Promise<void>; close: () => Promise<void> }> {
    return {
      write: async (payload: string) => {
        this.content = payload;
      },
      close: async () => undefined,
    };
  }
}

class MemoryDirectoryHandle {
  readonly kind = 'directory';
  readonly name: string;
  private readonly directories = new Map<string, MemoryDirectoryHandle>();
  private readonly files = new Map<string, MemoryFileHandle>();

  constructor(name: string) {
    this.name = name;
  }

  async queryPermission(): Promise<PermissionState> {
    return 'granted';
  }

  async requestPermission(): Promise<PermissionState> {
    return 'granted';
  }

  async getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<MemoryDirectoryHandle> {
    const existing = this.directories.get(name);
    if (existing) {
      return existing;
    }

    if (!options?.create) {
      throw new Error(`Directory "${name}" does not exist.`);
    }

    const handle = new MemoryDirectoryHandle(name);
    this.directories.set(name, handle);
    return handle;
  }

  async getFileHandle(name: string, options?: { create?: boolean }): Promise<MemoryFileHandle> {
    const existing = this.files.get(name);
    if (existing) {
      return existing;
    }

    if (!options?.create) {
      throw new Error(`File "${name}" does not exist.`);
    }

    const handle = new MemoryFileHandle(name);
    this.files.set(name, handle);
    return handle;
  }

  async removeEntry(name: string): Promise<void> {
    this.directories.delete(name);
    this.files.delete(name);
  }
}

export function setupMockProjectFileSystem(rootName = 'Storyboard Me'): { rootHandle: FileSystemDirectoryHandle; pickerMock: ReturnType<typeof vi.fn> } {
  const rootHandle = new MemoryDirectoryHandle(rootName) as unknown as FileSystemDirectoryHandle;
  const pickerMock = vi.fn().mockResolvedValue(rootHandle);

  Object.defineProperty(window, 'showDirectoryPicker', {
    configurable: true,
    writable: true,
    value: pickerMock,
  });

  return {
    rootHandle,
    pickerMock,
  };
}
