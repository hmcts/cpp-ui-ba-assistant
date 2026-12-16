import { saveFile } from './save-file';

describe('saveFile', () => {
  it('downloads the text under the name given, then frees the object URL', () => {
    URL.createObjectURL = jest.fn(() => 'blob:file');
    URL.revokeObjectURL = jest.fn();
    const click = jest
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    saveFile(document, 'chat.md', new Blob(['# Hi'], { type: 'text/markdown' }));

    const link = click.mock.instances[0] as unknown as HTMLAnchorElement;
    expect(link.download).toBe('chat.md');
    expect(link.href).toBe('blob:file');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:file');
    click.mockRestore();
  });
});
