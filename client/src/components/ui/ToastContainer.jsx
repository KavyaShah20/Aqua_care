import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';
import useToastStore from '../../store/toastStore';

const toastTypes = {
  success: {
    bg: 'bg-white border-slate-100 text-slate-800 shadow-xl',
    icon: <CheckCircle size={18} className="text-emerald-500 shrink-0 mt-0.5" />,
    badgeBg: 'bg-emerald-50 text-emerald-700 border border-emerald-100/30',
  },
  error: {
    bg: 'bg-white border-slate-100 text-slate-800 shadow-xl',
    icon: <AlertCircle size={18} className="text-rose-500 shrink-0 mt-0.5" />,
    badgeBg: 'bg-rose-50 text-rose-700 border border-rose-100/30',
  },
  info: {
    bg: 'bg-white border-slate-100 text-slate-800 shadow-xl',
    icon: <Info size={18} className="text-sky-500 shrink-0 mt-0.5" />,
    badgeBg: 'bg-sky-50 text-sky-700 border border-sky-100/30',
  },
};

const ToastContainer = () => {
  const { toasts, removeToast } = useToastStore();

  return (
    <div className="fixed bottom-5 right-5 z-[10000] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      <AnimatePresence>
        {toasts.map((toast) => {
          const config = toastTypes[toast.type] || toastTypes.info;
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 24, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.12 } }}
              layout
              className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl border ${config.bg} shadow-slate-200/50`}
            >
              {config.icon}
              <div className="flex-1 text-sm font-medium leading-relaxed pr-2">
                {toast.message}
              </div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="text-slate-400 hover:text-slate-600 transition-colors shrink-0 p-0.5 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <X size={14} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

export default ToastContainer;
