import { describe, it, expect, vi } from 'vitest';
import { exportSvgToString, downloadBlob } from '../png-exporter';

describe('png-exporter', () => {
  describe('exportSvgToString', () => {
    it('should serialize an SVG element to a string', () => {
      // Mock XMLSerializer
      const mockSerializeToString = vi.fn().mockReturnValue('<svg></svg>');
      global.XMLSerializer = vi.fn().mockImplementation(() => ({
        serializeToString: mockSerializeToString,
      })) as any;

      const svgElement = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const result = exportSvgToString(svgElement);

      expect(result).toBe('<svg></svg>');
      expect(mockSerializeToString).toHaveBeenCalledWith(svgElement);
    });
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
