import { Brand } from '../types';

const ARCHIVE_KEY = 'brandSparkArchive';

export const getArchivedBrands = (): Brand[] => {
    try {
        const stored = localStorage.getItem(ARCHIVE_KEY);
        if (!stored) {
            return [];
        }
        const brands = JSON.parse(stored) as Brand[];
        // Sort by newest first
        return brands.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (error) {
        console.error("Failed to parse archived brands:", error);
        return [];
    }
};

export const saveBrandToArchive = (brand: Omit<Brand, 'id' | 'createdAt'>): Brand => {
    const archivedBrands = getArchivedBrands();
    
    const newBrand: Brand = {
        ...brand,
        id: new Date().toISOString() + Math.random().toString(36).substring(2, 9),
        createdAt: new Date().toISOString(),
    };

    const updatedArchive = [newBrand, ...archivedBrands];
    
    try {
        localStorage.setItem(ARCHIVE_KEY, JSON.stringify(updatedArchive));
        return newBrand;
    } catch (error) {
        console.error("Failed to save brand to archive:", error);
        throw new Error("Could not save brand. Local storage might be full.");
    }
};
