// ===========================
// Image Editor - Advanced Version
// ===========================

class ImageEditor {
    constructor() {
        // DOM Elements
        this.elements = {
            upload: document.getElementById('upload'),
            uploadArea: document.getElementById('upload-area'),
            image: document.getElementById('image'),
            imageBox: document.getElementById('image-box'),
            download: document.getElementById('download'),
            reset: document.getElementById('reset'),
            actionButtons: document.getElementById('action-buttons')
        };

        // Filter Controls
        this.filters = {
            brightness: { element: document.getElementById('brightness'), value: 100, unit: '%', display: document.getElementById('brightness-value') },
            contrast: { element: document.getElementById('contrast'), value: 100, unit: '%', display: document.getElementById('contrast-value') },
            saturate: { element: document.getElementById('saturate'), value: 100, unit: '%', display: document.getElementById('saturate-value') },
            grayscale: { element: document.getElementById('grayscale'), value: 0, unit: '%', display: document.getElementById('grayscale-value') },
            sepia: { element: document.getElementById('sepia'), value: 0, unit: '%', display: document.getElementById('sepia-value') },
            blur: { element: document.getElementById('blur'), value: 0, unit: 'px', display: document.getElementById('blur-value') },
            hueRotate: { element: document.getElementById('hue-rotate'), value: 0, unit: '°', display: document.getElementById('hue-rotate-value') }
        };

        this.fileReader = new FileReader();
        this.currentImage = null;
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupDragAndDrop();
        this.disableControls(); // Disable controls on initialization
    }
    
    enableControls() {
        // Enable all filter controls
        Object.values(this.filters).forEach(filter => {
            filter.element.disabled = false;
        });
        
        // Enable action buttons
        this.elements.download.disabled = false;
        this.elements.reset.disabled = false;
    }
    
    disableControls() {
        // Disable all filter controls
        Object.values(this.filters).forEach(filter => {
            filter.element.disabled = true;
        });
        
        // Disable action buttons (already hidden but good practice)
        this.elements.download.disabled = true;
        this.elements.reset.disabled = true;
    }

    setupEventListeners() {
        // File upload
        this.elements.upload.addEventListener('change', (e) => this.handleFileSelect(e));
        
        // Reset button
        this.elements.reset.addEventListener('click', () => this.resetFilters());
        
        // Download button - FIXED
        this.elements.download.addEventListener('click', () => this.downloadImage());
        
        // Filter controls with debouncing
        Object.values(this.filters).forEach(filter => {
            filter.element.addEventListener('input', () => {
                this.updateFilterValue(filter);
                this.debounce(() => this.applyFilters(), 10)();
            });
        });

        // FileReader onload
        this.fileReader.onload = (e) => {
            this.currentImage = e.target.result;
            this.displayImage();
        };
    }

    setupDragAndDrop() {
        const uploadArea = this.elements.uploadArea;

        // Prevent default drag behaviors
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            uploadArea.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
            });
        });

        // Highlight drop area when dragging over it
        ['dragenter', 'dragover'].forEach(eventName => {
            uploadArea.addEventListener(eventName, () => {
                uploadArea.classList.add('drag-over');
            });
        });

        ['dragleave', 'drop'].forEach(eventName => {
            uploadArea.addEventListener(eventName, () => {
                uploadArea.classList.remove('drag-over');
            });
        });

        // Handle dropped files
        uploadArea.addEventListener('drop', (e) => {
            const files = e.dataTransfer.files;
            if (files.length > 0 && files[0].type.startsWith('image/')) {
                this.handleFile(files[0]);
            }
        });
    }

    handleFileSelect(event) {
        const file = event.target.files[0];
        if (file && file.type.startsWith('image/')) {
            this.handleFile(file);
        }
    }

    handleFile(file) {
        // Validate file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
            alert('File size exceeds 10MB limit. Please choose a smaller image.');
            return;
        }

        this.fileReader.readAsDataURL(file);
    }

    displayImage() {
        this.elements.image.src = this.currentImage;
        
        // Show image container and action buttons with animation
        this.elements.uploadArea.classList.add('hidden');
        this.elements.imageBox.classList.remove('hidden');
        this.elements.imageBox.classList.add('image-loaded');
        this.elements.actionButtons.classList.remove('hidden');
        
        // Enable controls now that image is loaded
        this.enableControls();
        
        // Apply current filters
        this.applyFilters();
    }

    updateFilterValue(filter) {
        filter.value = filter.element.value;
        filter.display.textContent = filter.value + filter.unit;
    }

    applyFilters() {
        const filterString = `
            brightness(${this.filters.brightness.value}%)
            contrast(${this.filters.contrast.value}%)
            saturate(${this.filters.saturate.value}%)
            grayscale(${this.filters.grayscale.value}%)
            sepia(${this.filters.sepia.value}%)
            blur(${this.filters.blur.value}px)
            hue-rotate(${this.filters.hueRotate.value}deg)
        `;
        
        this.elements.image.style.filter = filterString;
    }

    resetFilters() {
        // Reset all filter values to defaults
        const defaults = {
            brightness: 100,
            contrast: 100,
            saturate: 100,
            grayscale: 0,
            sepia: 0,
            blur: 0,
            hueRotate: 0
        };

        Object.keys(defaults).forEach(key => {
            const filter = this.filters[key];
            filter.value = defaults[key];
            filter.element.value = defaults[key];
            filter.display.textContent = defaults[key] + filter.unit;
        });

        this.applyFilters();
    }

    downloadImage() {
        // Create a canvas to export the filtered image
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = this.elements.image;

        // Wait for image to load if needed
        if (!img.complete) {
            img.onload = () => this.downloadImage();
            return;
        }

        // Set canvas dimensions to match image natural size
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;

        // Apply filters to canvas context
        ctx.filter = this.elements.image.style.filter;
        
        // Draw the image onto canvas
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        // Generate filename with timestamp
        const timestamp = new Date().toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '_');
        const filename = `edited_image_${timestamp}.png`;

        // Convert canvas to blob and trigger download
        canvas.toBlob((blob) => {
            if (!blob) {
                console.error('Failed to create blob');
                return;
            }

            // Create download link
            const url = URL.createObjectURL(blob);
            const downloadLink = document.createElement('a');
            downloadLink.href = url;
            downloadLink.download = filename;
            
            // Trigger download
            document.body.appendChild(downloadLink);
            downloadLink.click();
            document.body.removeChild(downloadLink);
            
            // Clean up the URL
            setTimeout(() => URL.revokeObjectURL(url), 100);
        }, 'image/png', 1.0);
    }

    // Debounce function for performance optimization
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
}

// Initialize the editor when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new ImageEditor();
});