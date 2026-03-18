import Logo from './Logo';

const Footer = () => {
  return (
    <footer className="bg-white border-t border-slate-200 py-6 px-6 mt-auto">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-slate-100 rounded-lg">
            <Logo size="sm" className="h-8" />
          </div>
          <div className="border-l border-slate-300 pl-3">
            <p className="text-sm font-semibold text-slate-800">Genware Technologies</p>
            <p className="text-xs text-slate-500">LeadGen Engine</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <p className="text-sm text-slate-500">
            © {new Date().getFullYear()} Genware Technologies. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
