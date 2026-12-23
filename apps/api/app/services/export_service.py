"""Export service."""

# An SVG file counts 96 pixels for each inch.
SVG_PIXELS_PER_INCH = 96

class ExportService:
    """Service for handling file exports."""
    
    @staticmethod
    def svg_to_png(svg_string: str, dpi: int = 300) -> bytes:
        """Converts an SVG string to PNG bytes.
        
        Args:
            svg_string: The SVG content.
            dpi: The resolution for the output PNG.
            
        Returns:
            PNG image as bytes.
        """
        try:
            import cairosvg
            return cairosvg.svg2png(bytestring=svg_string.encode('utf-8'), scale=dpi / SVG_PIXELS_PER_INCH)
        except (ImportError, OSError):
            raise RuntimeError("cairosvg or system Cairo C-library is not installed in the current environment")
