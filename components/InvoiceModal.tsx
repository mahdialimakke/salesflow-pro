import React from 'react';
import { Sale } from '../types';
import { X, Printer } from 'lucide-react';

interface InvoiceModalProps {
  sale: Sale;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ sale, onClose }) => {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 print:bg-white print:absolute print:inset-0">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl overflow-hidden print:shadow-none print:w-full print:max-w-none">
        <div className="flex justify-between items-center p-4 border-b print:hidden">
          <h2 className="text-lg font-semibold text-gray-800">Invoice Details</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-red-500 transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="p-8 bg-white" id="invoice-content">
          <div className="flex justify-between items-start mb-8">
            <div>
              <h1 className="text-3xl font-bold text-indigo-600 mb-2">INVOICE</h1>
              <p className="text-gray-500 text-sm">#{sale.invoiceNumber}</p>
            </div>
            <div className="text-right">
              <p className="font-semibold text-gray-800">SalesFlow Management</p>
              <p className="text-gray-500 text-sm">{new Date(sale.timestamp).toLocaleDateString()}</p>
            </div>
          </div>

          <div className="border-t border-b border-gray-200 py-4 mb-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs uppercase text-gray-400 font-semibold mb-1">Bill To (Customer)</p>
                <p className="text-gray-800 font-medium text-lg">{sale.customerFullName}</p>
                <p className="text-gray-600">{sale.businessType}</p>
              </div>
              <div className="text-right">
                <p className="text-xs uppercase text-gray-400 font-semibold mb-1">Status</p>
                <span className={`px-2 py-1 rounded text-sm font-medium ${sale.status === 'Completed' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                  {sale.status}
                </span>
              </div>
            </div>
          </div>

          <table className="w-full mb-8">
            <thead>
              <tr className="bg-gray-50">
                <th className="py-2 px-4 text-left text-sm font-semibold text-gray-600">Product/Service</th>
                <th className="py-2 px-4 text-center text-sm font-semibold text-gray-600">Quantity</th>
                <th className="py-2 px-4 text-right text-sm font-semibold text-gray-600">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="py-4 px-4 text-gray-800">{sale.productName}</td>
                <td className="py-4 px-4 text-center text-gray-800">{sale.quantity}</td>
                <td className="py-4 px-4 text-right text-gray-800">${sale.amount.toFixed(2)}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="border-t border-gray-200">
                <td colSpan={2} className="py-4 px-4 text-right font-semibold text-gray-600">Total Due:</td>
                <td className="py-4 px-4 text-right font-bold text-indigo-600 text-xl">${sale.amount.toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>

          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-xs uppercase text-gray-400 font-semibold mb-1">Customer Feedback / Notes</p>
            <p className="text-gray-700 italic">"{sale.feedback}"</p>
          </div>
        </div>

        <div className="p-4 border-t bg-gray-50 flex justify-end space-x-3 print:hidden">
          <button onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-100">
            Close
          </button>
          <button onClick={handlePrint} className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
            <Printer size={18} />
            <span>Print Invoice</span>
          </button>
        </div>
      </div>
    </div>
  );
};