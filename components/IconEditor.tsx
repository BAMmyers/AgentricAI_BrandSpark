import React, { useState, useRef, MouseEvent } from 'react';
import Spinner from './Spinner';

interface IconEditorProps {
    iconUrl: string;
    onIconEdited: (prompt: string, coords: { x: number; y: number }, dimensions: { width: number; height: number }) => Promise<void>;
    isLoading: boolean;
}

interface PopupState {
    visible: boolean;
    x: number;
    y: number;
    imageCoords: { x: number; y: number };
    prompt: string;
}

const IconEditor: React.FC<IconEditorProps> = ({ iconUrl, onIconEdited, isLoading }) => {
    const [zoom, setZoom] = useState(1);
    const [popup, setPopup] = useState<PopupState>({ visible: false, x: 0, y: 0, imageCoords: {x: 0, y: 0}, prompt: '' });
    const imageContainerRef = useRef<HTMLDivElement>(null);
    const imageRef = useRef<HTMLImageElement>(null);

    const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.2, 3));
    const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.2, 0.5));

    const handleImageClick = (e: MouseEvent<HTMLDivElement>) => {
        if (!imageRef.current) return;
        
        const rect = imageRef.current.getBoundingClientRect();
        // Calculate click position relative to the image
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Image has natural dimensions, but is scaled by zoom. We need the coordinates on the *natural* image
        const naturalWidth = imageRef.current.naturalWidth;
        const naturalHeight = imageRef.current.naturalHeight;
        
        const imageX = (x / rect.width) * naturalWidth;
        const imageY = (y / rect.height) * naturalHeight;
        
        setPopup({
            visible: true,
            x: e.pageX, // Use pageX/Y for positioning the popup on the page
            y: e.pageY,
            imageCoords: { x: imageX, y: imageY },
            prompt: ''
        });
    };

    const handleRevise = async () => {
        if (!popup.prompt.trim() || !imageRef.current) return;
        await onIconEdited(popup.prompt, popup.imageCoords, {
            width: imageRef.current.naturalWidth,
            height: imageRef.current.naturalHeight
        });
        setPopup({ ...popup, visible: false, prompt: '' });
    };

    return (
        <div className="space-y-4">
             <div ref={imageContainerRef} className="w-full h-96 bg-gray-900/50 rounded-lg overflow-hidden flex items-center justify-center relative cursor-crosshair">
                <div 
                    className="relative transition-transform duration-200 ease-in-out" 
                    style={{ transform: `scale(${zoom})` }}
                    onClick={handleImageClick}
                    role="button"
                    aria-label="Click to edit icon"
                >
                    <img
                        ref={imageRef}
                        src={iconUrl}
                        alt="Generated Icon"
                        className="max-w-full max-h-full object-contain"
                    />
                </div>
                 {isLoading && (
                    <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white z-20">
                        <Spinner className="w-10 h-10" />
                        <p className="mt-2 text-sm">Revising icon...</p>
                    </div>
                 )}
            </div>
            <div className="flex items-center justify-center gap-4">
                <button onClick={handleZoomOut} className="bg-gray-700 px-3 py-1 rounded-md hover:bg-gray-600">-</button>
                <span className="text-sm text-gray-400">Zoom</span>
                <button onClick={handleZoomIn} className="bg-gray-700 px-3 py-1 rounded-md hover:bg-gray-600">+</button>
            </div>

            {popup.visible && (
                <div 
                    className="fixed z-50 p-4 bg-gray-800 border border-gray-600 rounded-lg shadow-2xl animate-fade-in"
                    style={{ top: `${popup.y + 15}px`, left: `${popup.x}px`, transform: 'translateX(-50%)' }}
                >
                    <div className="w-64 space-y-2">
                        <label className="text-xs font-medium text-gray-300">Describe your revision:</label>
                        <input
                            type="text"
                            value={popup.prompt}
                            onChange={(e) => setPopup(p => ({ ...p, prompt: e.target.value }))}
                            onKeyDown={(e) => e.key === 'Enter' && handleRevise()}
                            placeholder="e.g., make this blue"
                            className="w-full bg-gray-700 border border-gray-600 rounded-md py-1 px-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            autoFocus
                        />
                         <div className="flex justify-end gap-2 pt-1">
                            <button onClick={() => setPopup(p => ({...p, visible: false}))} className="px-3 py-1 text-xs bg-gray-600 hover:bg-gray-500 rounded-md">Cancel</button>
                            <button onClick={handleRevise} disabled={!popup.prompt.trim() || isLoading} className="px-3 py-1 text-xs bg-indigo-600 hover:bg-indigo-700 rounded-md disabled:bg-gray-500">
                                {isLoading ? 'Revising...' : 'Revise'}
                            </button>
                         </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default IconEditor;
