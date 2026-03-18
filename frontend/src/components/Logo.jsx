import logo from '../images/logo1.jpg';

const Logo = ({ className = '', size = 'md' }) => {
  const sizeClasses = {
    sm: 'h-8',
    md: 'h-12',
    lg: 'h-16'
  };

  return (
    <div className={`relative inline-flex items-center justify-center ${className}`}>
      <img 
        src={logo} 
        alt="Genware Technologies" 
        className={`${sizeClasses[size]} w-auto object-contain rounded-full animate-glow-pulse`}
      />
    </div>
  );
};

export default Logo;
