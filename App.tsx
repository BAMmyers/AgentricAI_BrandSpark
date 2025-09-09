import React, { useState, useCallback, useEffect, useRef } from 'react';
import JSZip from 'jszip';
import { Step, Brand } from './types';
import { generateIcon, transformImage, generateLicense, editIcon } from './services/geminiService';
import { getArchivedBrands, saveBrandToArchive } from './services/archiveService';
import Spinner from './components/Spinner';
import ArchiveModal from './components/ArchiveModal';
import IconEditor from './components/IconEditor';

const SESSION_STORAGE_KEY = 'brandSparkSession';

// Helper components defined in the same file to keep file count low.
// These are defined OUTSIDE the main App component to prevent re-creation on every render.
const Stepper: React.FC<{ currentStep: Step }> = ({ currentStep }) => {
    const steps = [
        { id: Step.Brand, title: 'Brand' },
        { id: Step.Icon, title: 'Icon' },
        { id: Step.License, title: 'License' },
        { id: Step.Summary, title: 'Summary' },
    ];

    return (
        <nav className="flex items-center justify-center mb-12" aria-label="Progress">
            <ol role="list" className="flex items-center space-x-4 md:space-x-8">
                {steps.map((step, index) => (
                    <li key={step.title}>
                        <div className={`relative flex items-center ${index < steps.length - 1 ? 'pr-4 md:pr-8' : ''}`}>
                            {index < steps.length - 1 && (
                                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                                    <div className={`h-0.5 w-full ${step.id < currentStep ? 'bg-indigo-600' : 'bg-gray-700'}`}></div>
                                </div>
                            )}

                            <div className="relative flex h-8 w-8 items-center justify-center rounded-full">
                                {step.id < currentStep ? (
                                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600">
                                        <svg className="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                            <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.052-.143z" clipRule="evenodd" />
                                        </svg>
                                    </div>
                                ) : step.id === currentStep ? (
                                    <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-indigo-600 bg-gray-800">
                                        <span className="text-indigo-400">{step.id}</span>
                                    </div>
                                ) : (
                                    <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-gray-700 bg-gray-800">
                                        <span className="text-gray-500">{step.id}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </li>
                ))}
            </ol>
        </nav>
    );
};

interface BrandStepProps {
    brandName: string;
    setBrandName: (name: string) => void;
    authorName: string;
    setAuthorName: (name: string) => void;
    onNext: () => void;
}

const BrandStep: React.FC<BrandStepProps> = ({ brandName, setBrandName, authorName, setAuthorName, onNext }) => (
    <div className="animate-fade-in space-y-6">
        <h2 className="text-3xl font-bold text-center text-white">Let's Start with the Basics</h2>
        <p className="text-center text-gray-400">Define your brand's name and creator.</p>
        <div>
            <label htmlFor="brandName" className="block text-sm font-medium text-gray-300">Brand Name</label>
            <input
                type="text"
                id="brandName"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="e.g., Nova Systems"
                className="mt-1 block w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
        </div>
        <div>
            <label htmlFor="authorName" className="block text-sm font-medium text-gray-300">Author/Creator Name</label>
            <input
                type="text"
                id="authorName"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g., Jane Doe"
                className="mt-1 block w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
        </div>
        <button onClick={onNext} disabled={!brandName || !authorName} className="w-full bg-indigo-600 text-white font-bold py-2 px-4 rounded-md hover:bg-indigo-700 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors">
            Next
        </button>
    </div>
);

interface IconStepProps {
    onIconGenerated: (url: string) => void;
    onNext: () => void;
    iconUrl: string | null;
}

const IconStep: React.FC<IconStepProps> = ({ onIconGenerated, onNext, iconUrl }) => {
    const [mode, setMode] = useState<'generate' | 'transform'>('generate');
    const [prompt, setPrompt] = useState('');
    const [uploadedImage, setUploadedImage] = useState<string | null>(null);
    const [transformPrompt, setTransformPrompt] = useState('Make it a flat, minimalist vector icon');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleAction = async (action: () => Promise<string>) => {
        setIsLoading(true);
        setError(null);
        try {
            const url = await action();
            onIconGenerated(url);
        } catch (e: any) {
             console.error("Action failed:", e);
            setError(e.message || 'An unexpected error occurred.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleGenerate = () => handleAction(() => generateIcon(prompt));
    const handleTransform = () => handleAction(() => transformImage(uploadedImage!, transformPrompt));
    
    const handleIconEdit = (revisionPrompt: string, coords: {x: number, y: number}, dimensions: {width: number, height: number}) => {
        return handleAction(() => editIcon(iconUrl!, revisionPrompt, coords, dimensions));
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setUploadedImage(reader.result as string);
                onIconGenerated(''); // Clear previous icon when new one is uploaded
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <div className="animate-fade-in">
            {!iconUrl ? (
                <>
                    <h2 className="text-3xl font-bold text-center text-white mb-2">Create Your Icon</h2>
                    <p className="text-center text-gray-400 mb-6">Generate a new icon with AI or transform an existing image.</p>
                    <div className="flex justify-center mb-6">
                        <div className="relative grid grid-cols-2 gap-1 rounded-lg bg-gray-700 p-1">
                            <button onClick={() => setMode('generate')} className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${mode === 'generate' ? 'bg-indigo-600 text-white' : 'text-gray-300 hover:bg-gray-600'}`}>Generate</button>
                            <button onClick={() => setMode('transform')} className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${mode === 'transform' ? 'bg-indigo-600 text-white' : 'text-gray-300 hover:bg-gray-600'}`}>Transform</button>
                        </div>
                    </div>

                    {mode === 'generate' && (
                        <div className="space-y-4 animate-fade-in">
                            <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="e.g., A minimalist rocket ship soaring through a star field" rows={3} className="w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" />
                            <button onClick={handleGenerate} disabled={!prompt || isLoading} className="w-full flex justify-center items-center gap-2 bg-indigo-600 text-white font-bold py-2 px-4 rounded-md hover:bg-indigo-700 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors">
                                {isLoading && <Spinner className="w-5 h-5" />}
                                Generate Icon
                            </button>
                        </div>
                    )}

                    {mode === 'transform' && (
                        <div className="space-y-4 animate-fade-in">
                            <input type="file" accept="image/*" onChange={handleFileChange} className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700" />
                            {uploadedImage && <img src={uploadedImage} alt="Uploaded" className="mx-auto rounded-lg max-h-40" />}
                            <textarea value={transformPrompt} onChange={e => setTransformPrompt(e.target.value)} rows={2} className="w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" />
                            <button onClick={handleTransform} disabled={!uploadedImage || !transformPrompt || isLoading} className="w-full flex justify-center items-center gap-2 bg-indigo-600 text-white font-bold py-2 px-4 rounded-md hover:bg-indigo-700 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors">
                                {isLoading && <Spinner className="w-5 h-5" />}
                                Transform Image
                            </button>
                        </div>
                    )}
                </>
            ) : (
                 <div className="animate-fade-in">
                    <h2 className="text-3xl font-bold text-center text-white mb-2">Refine Your Icon</h2>
                    <p className="text-center text-gray-400 mb-6">Zoom in and click any part of the icon to revise it with a prompt.</p>
                     <IconEditor 
                        iconUrl={iconUrl}
                        onIconEdited={handleIconEdit}
                        isLoading={isLoading}
                    />
                 </div>
            )}
            
            {error && <div className="bg-red-900 border border-red-700 text-red-200 px-4 py-3 rounded-md my-4 text-sm text-center">{error}</div>}
            
            <div className="mt-8 flex gap-4">
                 <button onClick={() => onIconGenerated('')} disabled={!iconUrl} className="w-full bg-gray-600 text-white font-bold py-2 px-4 rounded-md hover:bg-gray-700 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors">
                    Start Over
                </button>
                <button onClick={onNext} disabled={!iconUrl || isLoading} className="w-full bg-green-600 text-white font-bold py-2 px-4 rounded-md hover:bg-green-700 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors">
                    Next
                </button>
            </div>
        </div>
    );
};

interface LicenseStepProps {
    brandName: string;
    authorName: string;
    licenseText: string;
    setLicenseText: (text: string) => void;
    onNext: () => void;
}

const LicenseStep: React.FC<LicenseStepProps> = ({ brandName, authorName, licenseText, setLicenseText, onNext }) => {
    const [allowCommercial, setAllowCommercial] = useState(false);
    const [requireAttribution, setRequireAttribution] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleGenerate = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const text = await generateLicense(brandName, authorName, allowCommercial, requireAttribution);
            setLicenseText(text);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div className="animate-fade-in">
            <h2 className="text-3xl font-bold text-center text-white mb-2">Craft Your License</h2>
            <p className="text-center text-gray-400 mb-6">Set the terms for your brand's use.</p>
            
            <div className="space-y-4 bg-gray-800 p-6 rounded-lg">
                <div className="flex items-center justify-between">
                    <span className="text-gray-300">Allow commercial use?</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" checked={allowCommercial} onChange={() => setAllowCommercial(!allowCommercial)} className="sr-only peer" />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                </div>
                <div className="flex items-center justify-between">
                    <span className="text-gray-300">Require attribution?</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" checked={requireAttribution} onChange={() => setRequireAttribution(!requireAttribution)} className="sr-only peer" />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                </div>
                <button onClick={handleGenerate} disabled={isLoading} className="w-full flex justify-center items-center gap-2 mt-4 bg-indigo-600 text-white font-bold py-2 px-4 rounded-md hover:bg-indigo-700 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors">
                    {isLoading && <Spinner className="w-5 h-5" />}
                    Generate License Text
                </button>
            </div>
            
            {error && <div className="bg-red-900 border border-red-700 text-red-200 px-4 py-3 rounded-md my-4 text-sm">{error}</div>}

            {licenseText && (
                <div className="mt-8">
                    <h3 className="text-xl font-semibold text-white mb-4">Generated License</h3>
                    <pre className="bg-gray-800 text-gray-300 p-4 rounded-lg whitespace-pre-wrap font-sans text-sm h-64 overflow-y-auto">{licenseText}</pre>
                </div>
            )}
            
            <button onClick={onNext} disabled={!licenseText} className="mt-8 w-full bg-green-600 text-white font-bold py-2 px-4 rounded-md hover:bg-green-700 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors">
                Finish
            </button>
        </div>
    );
};

interface SummaryStepProps {
    brandName: string;
    authorName: string;
    iconUrl: string;
    licenseText: string;
    onStartOver: () => void;
    onDownloadAndArchive: () => void;
}

const SummaryStep: React.FC<SummaryStepProps> = ({ brandName, iconUrl, licenseText, onStartOver, onDownloadAndArchive }) => {
    const copyToClipboard = (text: string) => navigator.clipboard.writeText(text);

    return (
        <div className="animate-fade-in text-center">
            <h2 className="text-3xl font-bold text-white">Your Brand Package is Ready!</h2>
            <p className="text-gray-400 mt-2 mb-8">You've successfully created your brand identity.</p>
            
            <div className="grid md:grid-cols-2 gap-8 text-left">
                <div className="bg-gray-800 p-6 rounded-lg">
                    <h3 className="text-2xl font-semibold text-white mb-4">Brand Identity</h3>
                    <div className="flex items-center space-x-4">
                        <img src={iconUrl} alt="Brand Icon" className="w-24 h-24 object-cover rounded-lg bg-gray-700" />
                        <div>
                             <p className="text-gray-400">Brand Name</p>
                             <h4 className="text-xl font-bold text-white">{brandName}</h4>
                        </div>
                    </div>
                </div>
                
                <div className="bg-gray-800 p-6 rounded-lg">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-2xl font-semibold text-white">License Agreement</h3>
                        <button onClick={() => copyToClipboard(licenseText)} className="text-sm bg-gray-700 hover:bg-gray-600 text-gray-300 font-medium py-1 px-3 rounded-md transition-colors">Copy</button>
                    </div>
                     <pre className="text-gray-300 p-4 bg-gray-900 rounded-lg whitespace-pre-wrap font-sans text-xs h-32 overflow-y-auto">{licenseText}</pre>
                </div>
            </div>

            <div className="mt-12 flex flex-col sm:flex-row justify-center items-center gap-4">
                 <button onClick={onDownloadAndArchive} className="w-full sm:w-auto bg-indigo-600 text-white font-bold py-3 px-6 rounded-md hover:bg-indigo-700 transition-colors">
                    Download & Archive BrandSpark
                </button>
                <button onClick={onStartOver} className="w-full sm:w-auto bg-gray-600 text-white font-bold py-3 px-6 rounded-md hover:bg-gray-700 transition-colors">
                    Create Another
                </button>
            </div>
        </div>
    );
};


const App: React.FC = () => {
    // Function to load state from localStorage
    const loadState = () => {
        try {
            const savedState = localStorage.getItem(SESSION_STORAGE_KEY);
            if (savedState) {
                return JSON.parse(savedState);
            }
        } catch (error) {
            console.error("Could not load session state:", error);
        }
        return {
            step: Step.Brand,
            brandName: '',
            authorName: '',
            iconUrl: null,
            licenseText: '',
        };
    };

    const [step, setStep] = useState<Step>(() => loadState().step);
    const [brandName, setBrandName] = useState<string>(() => loadState().brandName);
    const [authorName, setAuthorName] = useState<string>(() => loadState().authorName);
    const [iconUrl, setIconUrl] = useState<string | null>(() => loadState().iconUrl);
    const [licenseText, setLicenseText] = useState<string>(() => loadState().licenseText);

    const [isArchiveOpen, setIsArchiveOpen] = useState(false);
    const [archivedBrands, setArchivedBrands] = useState<Brand[]>([]);

     // Effect to save state to localStorage whenever it changes
    useEffect(() => {
        const stateToSave = {
            step,
            brandName,
            authorName,
            iconUrl,
            licenseText,
        };
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(stateToSave));
    }, [step, brandName, authorName, iconUrl, licenseText]);

    useEffect(() => {
        // Load brands from localStorage on initial render
        setArchivedBrands(getArchivedBrands());
    }, []);

    const handleNext = () => setStep(prev => Math.min(prev + 1, 4));
    
    const handleIconGenerated = (url: string) => {
        setIconUrl(url);
    };

    const startOver = () => {
        // Clear session and state
        localStorage.removeItem(SESSION_STORAGE_KEY);
        setStep(Step.Brand);
        setBrandName('');
        setAuthorName('');
        setIconUrl(null);
        setLicenseText('');
    };

    const handleDownloadAndArchive = async () => {
        if (!brandName || !authorName || !iconUrl || !licenseText) {
            alert("Error: Missing brand components. Cannot export.");
            return;
        }

        try {
            const newBrandData = { brandName, authorName, iconUrl, licenseText };
            const savedBrand = saveBrandToArchive(newBrandData);
            setArchivedBrands(prev => [savedBrand, ...prev]);

            const zip = new JSZip();
            zip.file("LICENSE.txt", licenseText);
            const readmeContent = `# ${brandName}\n\n**Author:** ${authorName}\n\n## Icon\n\n![Brand Icon](./icon.png)`;
            zip.file("Brand_README.md", readmeContent);

            const response = await fetch(iconUrl);
            const blob = await response.blob();
            zip.file("icon.png", blob);

            const zipBlob = await zip.generateAsync({ type: "blob" });
            const link = document.createElement("a");
            link.href = URL.createObjectURL(zipBlob);
            link.download = `${brandName}_BrandSpark.zip`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(link.href);

        } catch (error) {
            console.error("Failed to download or archive brand:", error);
            alert(`An error occurred: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    };

    const renderStep = () => {
        switch (step) {
            case Step.Brand:
                return <BrandStep brandName={brandName} setBrandName={setBrandName} authorName={authorName} setAuthorName={setAuthorName} onNext={handleNext} />;
            case Step.Icon:
                return <IconStep onIconGenerated={handleIconGenerated} onNext={handleNext} iconUrl={iconUrl} />;
            case Step.License:
                return <LicenseStep brandName={brandName} authorName={authorName} licenseText={licenseText} setLicenseText={setLicenseText} onNext={handleNext} />;
            case Step.Summary:
                return iconUrl && <SummaryStep brandName={brandName} authorName={authorName} iconUrl={iconUrl} licenseText={licenseText} onStartOver={startOver} onDownloadAndArchive={handleDownloadAndArchive}/>;
            default:
                return null;
        }
    };

    return (
        <div className="min-h-screen bg-gray-900 text-white font-sans flex flex-col items-center justify-center p-4">
            <header className="w-full max-w-4xl text-center mb-8 relative">
                <h1 className="text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-indigo-600">
                    AgentricAI_BrandSpark
                </h1>
                <p className="text-gray-400 mt-2">Forge your complete brand identity in minutes.</p>
                <button 
                    onClick={() => setIsArchiveOpen(true)}
                    className="absolute top-0 right-0 bg-gray-700 text-white font-bold py-2 px-4 rounded-md hover:bg-gray-600 transition-colors text-sm"
                >
                    View Archive
                </button>
            </header>

            <main className="w-full max-w-4xl bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl shadow-2xl p-6 md:p-10">
                <Stepper currentStep={step} />
                {renderStep()}
            </main>

            <footer className="text-center text-gray-500 mt-8 text-sm">
                <p>Powered by Google Gemini. Built for creativity.</p>
            </footer>

            <ArchiveModal 
                isOpen={isArchiveOpen}
                onClose={() => setIsArchiveOpen(false)}
                brands={archivedBrands}
            />
        </div>
    );
};

export default App;
