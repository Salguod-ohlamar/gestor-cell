import imageCompression from 'browser-image-compression';

export const readCompressedImage = async (file, options) => {
    const compressedFile = await imageCompression(file, options);

    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                resolve(reader.result);
            } else {
                reject(new Error('Não foi possível ler a imagem.'));
            }
        };
        reader.onerror = () => reject(reader.error || new Error('Não foi possível ler a imagem.'));
        reader.readAsDataURL(compressedFile);
    });
};
