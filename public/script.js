document.addEventListener('DOMContentLoaded', () => {
  const uploadBtn = document.getElementById('uploadBtn');
  const uploadSection = document.getElementById('uploadSection');
  const dropZone = document.getElementById('dropZone');
  const fileInput = document.getElementById('fileInput');
  const folderInput = document.getElementById('folderInput');
  const progressContainer = document.getElementById('progressContainer');
  const progressFill = document.getElementById('progressFill');
  const progressPercent = document.getElementById('progressPercent');
  const galleryGrid = document.getElementById('galleryGrid');
  const loadingState = document.getElementById('loadingState');
  const folderNav = document.getElementById('folderNav');

  // Lightbox elements
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const closeLightboxBtn = document.getElementById('closeLightbox');
  const deleteImgBtn = document.getElementById('deleteImgBtn');

  // API Paths
  const UPLOAD_API = '/api/upload';
  const IMAGES_API = '/api/images';
  const DELETE_API = '/api/images';

  let currentPrefix = '';
  let currentImageKey = null;

  // Toggle Upload Section
  uploadBtn.addEventListener('click', () => {
    uploadSection.classList.toggle('hidden');
    if (!uploadSection.classList.contains('hidden')) {
      uploadBtn.innerHTML = 'Close Upload';
      uploadBtn.classList.remove('primary-btn');
      uploadBtn.classList.add('secondary-btn');
    } else {
      uploadBtn.innerHTML = '+ Upload Photo';
      uploadBtn.classList.remove('secondary-btn');
      uploadBtn.classList.add('primary-btn');
    }
  });

  // Drag and Drop implementation
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, preventDefaults, false);
  });

  function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
  });

  dropZone.addEventListener('drop', handleDrop, false);

  function handleDrop(e) {
    let dt = e.dataTransfer;
    let files = dt.files;
    handleFiles(files);
  }

  fileInput.addEventListener('change', function() {
    handleFiles(this.files);
  });

  function handleFiles(files) {
    if (files.length > 0) {
      uploadFile(files[0]);
    }
  }

  // File Upload via fetch to Node Express Backend
  function uploadFile(file) {
    if (!file.type.startsWith('image/')) {
      alert("Please upload an image file.");
      return;
    }

    const formData = new FormData();
    formData.append('photo', file);
    
    // Add prefix state or custom input folder
    let folderToUploadTo = currentPrefix;
    if (folderInput.value.trim() !== '') {
      // Prioritize the user input if they typed something
      let typedFolder = folderInput.value.trim();
      // Ensure no leading slash on custom
      if(typedFolder.startsWith('/')) typedFolder = typedFolder.substring(1);
      // Ensure trailing slash
      if(!typedFolder.endsWith('/')) typedFolder += '/';
      
      folderToUploadTo = typedFolder;
    }
    
    if (folderToUploadTo) {
      formData.append('folder', folderToUploadTo);
    }

    // Show Progress UX
    dropZone.classList.add('hidden');
    progressContainer.classList.remove('hidden');
    progressFill.style.width = '30%';
    progressPercent.innerText = '30%';

    fetch(UPLOAD_API, {
      method: 'POST',
      body: formData
    })
    .then(response => {
      progressFill.style.width = '70%';
      progressPercent.innerText = '70%';
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response.json();
    })
    .then(data => {
      progressFill.style.width = '100%';
      progressPercent.innerText = '100%';
      setTimeout(() => {
        // Reset UX
        progressContainer.classList.add('hidden');
        dropZone.classList.remove('hidden');
        progressFill.style.width = '0%';
        folderInput.value = ''; // clear input
        
        // Auto navigate to the folder they uploaded to, or refresh current
        if (data.folder && currentPrefix !== data.folder) {
          currentPrefix = data.folder;
        }
        
        // Refresh the gallery
        fetchImages(currentPrefix); 
      }, 500);
    })
    .catch(error => {
      console.error('Upload Error:', error);
      alert('Upload failed. Check console or backend logs.');
      progressContainer.classList.add('hidden');
      dropZone.classList.remove('hidden');
    });
  }

  // Fetch Images from Node Backend
  function fetchImages(prefix = '') {
    currentPrefix = prefix;
    galleryGrid.innerHTML = ''; // clear grid
    galleryGrid.appendChild(loadingState);
    loadingState.classList.remove('hidden');
    
    renderBreadcrumbs(prefix);

    const url = IMAGES_API + (prefix ? `?folder=${encodeURIComponent(prefix)}` : '');

    fetch(url)
      .then(response => response.json())
      .then(data => {
        loadingState.classList.add('hidden');
        
        const hasFolders = data.folders && data.folders.length > 0;
        const hasImages = data.images && data.images.length > 0;

        if (hasFolders || hasImages) {
          // Render Folders First
          if (hasFolders) {
            data.folders.forEach(folderPrefix => {
              const item = createFolderItem(folderPrefix);
              galleryGrid.appendChild(item);
            });
          }

          // Then Render Images
          if (hasImages) {
            data.images.forEach(image => {
              const item = createGalleryItem(image.url, image.key);
              galleryGrid.appendChild(item);
            });
          }
        } else {
          galleryGrid.innerHTML = `
            <div class="loading-state" style="grid-column: 1 / -1; padding-top: 2rem;">
              <p style="text-align: center; color: var(--text-secondary);">
                This folder is empty.<br><br>Upload some photos to see them here!
              </p>
            </div>
          `;
        }
      })
      .catch(error => {
        console.error('Error fetching images:', error);
        loadingState.innerHTML = '<p>Error loading gallery. Did you configure AWS keys?</p>';
      });
  }

  // Render Breadcrumb Navigation
  function renderBreadcrumbs(prefix) {
    folderNav.innerHTML = '';
    
    const parts = prefix.split('/').filter(p => p.length > 0);
    
    // Home Breadcrumb
    const homeEl = document.createElement('span');
    homeEl.className = 'breadcrumb-item';
    homeEl.innerText = '🏠 Home';
    homeEl.onclick = () => fetchImages('');
    folderNav.appendChild(homeEl);

    // Separators and deeper paths
    let currentPath = '';
    parts.forEach((part, index) => {
      const sep = document.createElement('span');
      sep.className = 'breadcrumb-separator';
      sep.innerText = ' / ';
      folderNav.appendChild(sep);

      currentPath += part + '/';
      const crumbPath = currentPath; // closure

      const partEl = document.createElement('span');
      partEl.className = 'breadcrumb-item';
      partEl.innerText = part;
      if (index === parts.length - 1) {
        partEl.style.color = 'var(--text-primary)';
      } else {
        partEl.onclick = () => fetchImages(crumbPath);
      }
      folderNav.appendChild(partEl);
    });
  }

  // Create Folder HTML element
  function createFolderItem(folderPrefix) {
    const div = document.createElement('div');
    div.className = 'gallery-item folder';
    
    // Extract just the folder name without trailing slash and parent paths
    const parts = folderPrefix.split('/').filter(p => p.length > 0);
    const folderName = parts[parts.length - 1];

    div.innerHTML = `
      <svg class="folder-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M2 11V4.6C2 4.26863 2.26863 4 2.6 4H8.77805C8.92127 4 9.05977 4.05124 9.16853 4.14361L12 6.55GV6.55C12.1631 6.68856 12.3708 6.76471 12.5858 6.76471H21.4C21.7314 6.76471 22 7.03334 22 7.36471V11M2 11V19.4C2 19.7314 2.26863 20 2.6 20H21.4C21.7314 20 22 19.7314 22 19.4V11M2 11H22" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <div class="folder-name">${folderName}</div>
    `;

    div.addEventListener('click', () => {
      fetchImages(folderPrefix);
    });

    return div;
  }

  // Create Gallery Image HTML element
  function createGalleryItem(url, key) {
    const div = document.createElement('div');
    div.className = 'gallery-item';
    
    // Display name logic
    const parts = key.split('/');
    const filename = parts[parts.length - 1];
    const displayName = filename.substring(filename.indexOf('-') + 1) || 'Image';

    div.innerHTML = `
      <img src="${url}" alt="${displayName}" loading="lazy">
      <div class="item-overlay">
        <div class="item-name">${displayName}</div>
      </div>
    `;

    // Click to View
    div.addEventListener('click', () => {
      openLightbox(url, displayName, key);
    });

    return div;
  }

  // Lightbox Implementation
  function openLightbox(url, caption, key) {
    currentImageKey = key;
    lightboxImg.src = url;
    lightboxCaption.innerText = caption;
    lightbox.classList.remove('hidden');
  }

  closeLightboxBtn.addEventListener('click', () => {
    lightbox.classList.add('hidden');
    currentImageKey = null;
  });

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) {
      lightbox.classList.add('hidden');
      currentImageKey = null;
    }
  });

  // Delete Image Implementation
  deleteImgBtn.addEventListener('click', () => {
    if (!currentImageKey) return;
    
    // Using simple immediate deletion per user requirement
    fetch(`${DELETE_API}?key=${encodeURIComponent(currentImageKey)}`, {
      method: 'DELETE'
    })
    .then(response => {
      if (!response.ok) {
        throw new Error('Failed to delete');
      }
      return response.json();
    })
    .then(data => {
      lightbox.classList.add('hidden');
      currentImageKey = null;
      // Refresh the current folder view
      fetchImages(currentPrefix);
    })
    .catch(error => {
      console.error('Error deleting image:', error);
      alert('Failed to delete image. Please try again.');
    });
  });

  // Initial Fetch on load
  fetchImages();
});
