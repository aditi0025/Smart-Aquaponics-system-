import os
import pickle
import numpy as np
import pandas as pd
from skl2onnx import convert_sklearn
from skl2onnx.common.data_types import FloatTensorType
from onnxruntime.quantization import quantize_dynamic, QuantType

MODEL_PATH = os.path.join(os.path.dirname(__file__), 'model.pkl')
ONNX_PATH = os.path.join(os.path.dirname(__file__), 'model.onnx')
ONNX_Q8_PATH = os.path.join(os.path.dirname(__file__), 'model_q8.onnx')

# Load trained pipeline
with open(MODEL_PATH, 'rb') as f:
    model_blob = pickle.load(f)
pipe = model_blob['pipeline']

# Convert to ONNX
initial_type = [('float_input', FloatTensorType([None, 4]))]
# skl2onnx expects named inputs and doesn't preserve pipeline's column names, use dict
onnx_model = convert_sklearn(pipe, initial_types=initial_type, target_opset=17)
with open(ONNX_PATH, 'wb') as f:
    f.write(onnx_model.SerializeToString())

print(f'Converted model saved as {ONNX_PATH}')

# Quantize to 8-bit if supported
try:
    quantize_dynamic(ONNX_PATH, ONNX_Q8_PATH, weight_type=QuantType.QInt8)
    print(f'Quantized model saved as {ONNX_Q8_PATH}')
    quantized_path = ONNX_Q8_PATH
except Exception as e:
    print('Quantization warning (fallback):', e)
    quantized_path = ONNX_PATH

# Quick validation
import onnxruntime as ort
sess = ort.InferenceSession(quantized_path)
inputs = {
    sess.get_inputs()[0].name:
    np.array([[80.0, 40.0, 0.6, 1500.0]], dtype=np.float32)
}
out = sess.run(None, inputs)
print('ONNX inference outputs:', out)
