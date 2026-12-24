import { describe, it, expect, vi } from 'vitest';
import { downloadBlob, exportProblem } from '../save-figure';

describe('save-figure', () => {
  it('says how a picture that is too large can be saved', () => {
    expect(exportProblem('tiff', 1000)).toBe('The figure could not be exported. The picture may be too large for this browser, so try a lower resolution.');
    expect(exportProblem('png', 300)).toBe('The figure could not be exported. Please try again.');
    expect(exportProblem('svg', 1000)).toBe('The figure could not be exported. Please try again.');
  });

  describe('downloadBlob', () => {
    it('should trigger a download with the correct file name', () => {
      const mockCreateObjectURL = vi.fn().mockReturnValue('blob:url');
      const mockRevokeObjectURL = vi.fn();
      global.URL.createObjectURL = mockCreateObjectURL;
      global.URL.revokeObjectURL = mockRevokeObjectURL;

      const mockClick = vi.fn();
      const mockAppendChild = vi.spyOn(document.body, 'appendChild').mockImplementation(() => null as any);
      const mockRemoveChild = vi.spyOn(document.body, 'removeChild').mockImplementation(() => null as any);
      
      const mockLinkElement = {
        href: '',
        download: '',
        click: mockClick,
      };

      vi.spyOn(document, 'createElement').mockReturnValue(mockLinkElement as any);

      const blob = new Blob(['data'], { type: 'image/png' });
      downloadBlob(blob, 'test.png');

      expect(mockCreateObjectURL).toHaveBeenCalledWith(blob);
      expect(document.createElement).toHaveBeenCalledWith('a');
      expect(mockLinkElement.href).toBe('blob:url');
      expect(mockLinkElement.download).toBe('test.png');
      expect(mockAppendChild).toHaveBeenCalledWith(mockLinkElement);
      expect(mockClick).toHaveBeenCalled();
      expect(mockRemoveChild).toHaveBeenCalledWith(mockLinkElement);
      expect(mockRevokeObjectURL).toHaveBeenCalledWith('blob:url');

      mockAppendChild.mockRestore();
      mockRemoveChild.mockRestore();
    });
  });
});
