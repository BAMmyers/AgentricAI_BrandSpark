import React, { useState } from 'react';
import { Brand } from '../types';

interface ArchiveModalProps {
    isOpen: boolean;
    onClose: () => void;
    brands: Brand[];
}

const ArchiveModal: React.FC<ArchiveModalProps> = ({ isOpen, onClose, brands }) => {
    const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null);
    
    if (!isOpen) return null;

    const handleViewDetails = (brand: Brand) => {
        setSelectedBrand(brand);
    };

    const handleBackToList = () => {
        setSelectedBrand(null);
    };

    return (
        <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in"
            onClick={onClose}
            aria-modal="true"
            role="dialog"
        >
            <div 
                className="bg-gray-800 border border-gray-700 rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col"
                onClick={e => e.stopPropagation()}
            >
                <header className="flex items-center justify-between p-4 border-b border-gray-700">
                    <h2 className="text-xl font-bold text-white">
                        {selectedBrand ? `Details for ${selectedBrand.brandName}` : "Brand Archive"}
                    </h2>
                    {selectedBrand ? (
                         <button onClick={handleBackToList} className="text-sm bg-gray-700 hover:bg-gray-600 text-gray-300 font-medium py-1 px-3 rounded-md transition-colors">&larr; Back to List</button>
                    ) : (
                        <button onClick={onClose} className="text-gray-400 hover:text-white">&times;</button>
                    )}
                </header>

                <main className="p-6 overflow-y-auto">
                    {!selectedBrand ? (
                        brands.length > 0 ? (
                             <ul className="space-y-4">
                                {brands.map(brand => (
                                    <li key={brand.id} className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                                        <div className="flex items-center gap-4">
                                            <img src={brand.iconUrl} alt={`${brand.brandName} icon`} className="w-12 h-12 rounded-md bg-gray-800 object-cover" />
                                            <div>
                                                <p className="font-semibold text-white">{brand.brandName}</p>
                                                <p className="text-xs text-gray-400">Created: {new Date(brand.createdAt).toLocaleDateString()}</p>
                                            </div>
                                        </div>
                                        <button onClick={() => handleViewDetails(brand)} className="text-sm bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-1 px-3 rounded-md transition-colors">View Details</button>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className="text-center py-12">
                                <p className="text-gray-400">Your brand archive is empty.</p>
                                <p className="text-sm text-gray-500 mt-2">Create and archive a brand to see it here.</p>
                            </div>
                        )
                    ) : (
                        <div className="animate-fade-in">
                            <div className="grid md:grid-cols-2 gap-6 text-left">
                                <div className="bg-gray-900/50 p-4 rounded-lg">
                                    <h3 className="text-lg font-semibold text-white mb-3">Brand Identity</h3>
                                    <div className="flex items-center space-x-4">
                                        <img src={selectedBrand.iconUrl} alt="Brand Icon" className="w-20 h-20 object-cover rounded-lg bg-gray-700" />
                                        <div>
                                            <p className="text-gray-400 text-sm">Brand Name</p>
                                            <h4 className="text-lg font-bold text-white">{selectedBrand.brandName}</h4>
                                             <p className="text-gray-400 text-sm mt-1">Author</p>
                                            <h4 className="text-md font-bold text-white">{selectedBrand.authorName}</h4>
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-gray-900/50 p-4 rounded-lg flex flex-col">
                                    <h3 className="text-lg font-semibold text-white mb-3">License Agreement</h3>
                                    <pre className="flex-grow text-gray-300 bg-gray-800 p-2 rounded-md whitespace-pre-wrap font-sans text-xs overflow-y-auto h-32">{selectedBrand.licenseText}</pre>
                                </div>
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
};

export default ArchiveModal;
