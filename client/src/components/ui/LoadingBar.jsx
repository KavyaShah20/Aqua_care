import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useLoadingStore from '../../store/loadingStore';

const LoadingBar = () => {
  const isLoading = useLoadingStore((state) => state.isLoading);

  return (
    <div className="fixed top-0 left-0 right-0 h-[3px] z-[10000] pointer-events-none">
      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ width: '0%', opacity: 1 }}
            animate={{
              width: ['0%', '30%', '65%', '85%', '90%'],
            }}
            exit={{
              width: '100%',
              opacity: 0,
              transition: { duration: 0.2, ease: 'easeOut' },
            }}
            transition={{
              duration: 10,
              times: [0, 0.1, 0.4, 0.8, 1],
              ease: 'easeOut',
            }}
            className="h-full bg-gradient-to-r from-sky-400 via-blue-500 to-sky-600 shadow-[0_0_8px_rgba(56,189,248,0.7)]"
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default LoadingBar;
