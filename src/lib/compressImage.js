export function compressImage(file, maxDimension = 1200, quality = 0.75) {
    return new Promise((resolve, reject) => {
        // Se per qualche motivo non è un'immagine (es. PDF), restituisci il file originale
        if (!file.type.startsWith('image/')) {
            resolve(file);
            return;
        }

        const reader = new FileReader();
        reader.readAsDataURL(file);

        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;

            img.onload = () => {
                let { width, height } = img;

                if (width > maxDimension || height > maxDimension) {
                    if (width > height) {
                        height = Math.round((height * maxDimension) / width);
                        width = maxDimension;
                    } else {
                        width = Math.round((width * maxDimension) / height);
                        height = maxDimension;
                    }
                }

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                canvas.toBlob(
                    (blob) => {
                        if (!blob) {
                            reject(new Error('Errore durante la compressione dell\'immagine'));
                            return;
                        }
                        const nomePulito = file.name.replace(/\.[^/.]+$/, '') + '.jpg';
                        const fileCompresso = new File([blob], nomePulito, {
                            type: 'image/jpeg',
                            lastModified: Date.now(),
                        });
                        resolve(fileCompresso);
                    },
                    'image/jpeg',
                    quality
                );
            };

            img.onerror = (err) => reject(err);
        };

        reader.onerror = (err) => reject(err);
    });
}