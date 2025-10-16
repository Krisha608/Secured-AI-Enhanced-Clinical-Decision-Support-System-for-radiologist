# import os
# import argparse
# from pathlib import Path
# import shutil
# import subprocess
# import sys
# import tempfile
# import torch
# import torch.nn as nn
# import pandas as pd
# import numpy as np
# import utils
# from models.bert_labeler import bert_labeler
# from bert_tokenizer import tokenize
# from transformers import BertTokenizer
# from collections import OrderedDict
# from datasets.unlabeled_dataset import UnlabeledDataset
# from constants import *
# from tqdm import tqdm
# from typing import List

# # -------- ABSOLUTE PATHS (adjust if your tree is different) --------
# # ai-service/app/main.py -> parents[1] = ai-service, parents[2] = Radiologist(3)
# REPO_ROOT     = Path(__file__).resolve().parents[2]
# CHEXBERT_DIR  = REPO_ROOT / "CheXbert"
# LABEL_PY      = CHEXBERT_DIR / "src" / "label.py"
# CKPT_PATH     = CHEXBERT_DIR / "chexbert.pth"   # or CHEXBERT_DIR/"checkpoints"/"chexbert.pth"

# def run_chexbert_on_text(impression: str) -> list[str]:
#     """
#     Create a tiny CSV with a single 'Report Impression' row, call CheXbert CLI,
#     read back labels, return [] if anything fails.
#     """
#     try:
#         if not LABEL_PY.exists():
#             print(f"[CheXbert] label.py not found: {LABEL_PY}")
#             return []
#         if not CKPT_PATH.exists():
#             print(f"[CheXbert] checkpoint not found: {CKPT_PATH}")
#             return []

#         tmp = Path(tempfile.mkdtemp())
#         try:
#             # CheXbert expects a CSV with column "Report Impression"
#             csv_in   = tmp / "input.csv"
#             out_dir  = tmp
#             csv_in.write_text('Report Impression\n' + impression.replace('\n', ' ') + '\n',
#                               encoding='utf-8')

#             cmd = [
#                 sys.executable,               # use SAME interpreter as uvicorn
#                 str(LABEL_PY),
#                 "-d", str(csv_in),
#                 "-o", str(out_dir),
#                 "-c", str(CKPT_PATH),
#             ]

#             r = subprocess.run(cmd, cwd=str(CHEXBERT_DIR),
#                                capture_output=True, text=True)
#             if r.returncode != 0:
#                 print("[CheXbert STDERR]\n", r.stderr)
#                 print("[CheXbert STDOUT]\n", r.stdout)
#                 return []

#             # CheXbert writes labeled_reports.csv; read it and return columns as strings
#             labeled_csv = out_dir / "labeled_reports.csv"
#             if not labeled_csv.exists():
#                 print("[CheXbert] labeled_reports.csv not found")
#                 return []

#             import pandas as pd
#             df = pd.read_csv(labeled_csv)
#             # Return a simple list like ["Atelectasis:1", "Cardiomegaly:0", ...]
#             labels = []
#             for col in df.columns:
#                 if col == "Report Impression" or col == "image_path":
#                     continue
#                 val = df.iloc[0][col]
#                 labels.append(f"{col}:{val}")
#             return labels
#         finally:
#             shutil.rmtree(tmp, ignore_errors=True)
#     except Exception as e:
#         print("[CheXbert exception]", e)
#         return []

# def collate_fn_no_labels(sample_list):
#     """Custom collate function to pad reports in each batch to the max len,
#        where the reports have no associated labels
#     @param sample_list (List): A list of samples. Each sample is a dictionary with
#                                keys 'imp', 'len' as returned by the __getitem__
#                                function of ImpressionsDataset

#     @returns batch (dictionary): A dictionary with keys 'imp' and 'len' but now
#                                  'imp' is a tensor with padding and batch size as the
#                                  first dimension. 'len' is a list of the length of 
#                                  each sequence in batch
#     """
#     tensor_list = [s['imp'] for s in sample_list]
#     batched_imp = torch.nn.utils.rnn.pad_sequence(tensor_list,
#                                                   batch_first=True,
#                                                   padding_value=PAD_IDX)
#     len_list = [s['len'] for s in sample_list]
#     batch = {'imp': batched_imp, 'len': len_list}
#     return batch

# def load_unlabeled_data(csv_path, batch_size=BATCH_SIZE, num_workers=NUM_WORKERS,
#                         shuffle=False):
#     """ Create UnlabeledDataset object for the input reports
#     @param csv_path (string): path to csv file containing reports
#     @param batch_size (int): the batch size. As per the BERT repository, the max batch size
#                              that can fit on a TITAN XP is 6 if the max sequence length
#                              is 512, which is our case. We have 3 TITAN XP's
#     @param num_workers (int): how many worker processes to use to load data
#     @param shuffle (bool): whether to shuffle the data or not  
    
#     @returns loader (dataloader): dataloader object for the reports
#     """
#     collate_fn = collate_fn_no_labels
#     dset = UnlabeledDataset(csv_path)
#     loader = torch.utils.data.DataLoader(dset, batch_size=batch_size, shuffle=shuffle,
#                                          num_workers=num_workers, collate_fn=collate_fn)
#     return loader
    
# def label(checkpoint_path, csv_path):
#     """Labels a dataset of reports
#     @param checkpoint_path (string): location of saved model checkpoint 
#     @param csv_path (string): location of csv with reports

#     @returns y_pred (List[List[int]]): Labels for each of the 14 conditions, per report  
#     """
#     ld = load_unlabeled_data(csv_path)
    
#     model = bert_labeler()
#     device = torch.device("cuda:0" if torch.cuda.is_available() else "cpu")
#     if torch.cuda.device_count() > 0: #works even if only 1 GPU available
#         print("Using", torch.cuda.device_count(), "GPUs!")
#         model = nn.DataParallel(model) #to utilize multiple GPU's
#         model = model.to(device)
#         checkpoint = torch.load(checkpoint_path)
#         model.load_state_dict(checkpoint['model_state_dict'])
#     else:
#         checkpoint = torch.load(checkpoint_path, map_location=torch.device('cpu'))
#         new_state_dict = OrderedDict()
#         for k, v in checkpoint['model_state_dict'].items():
#             name = k[7:] # remove `module.`
#             new_state_dict[name] = v
#         model.load_state_dict(new_state_dict)
        
#     was_training = model.training
#     model.eval()
#     y_pred = [[] for _ in range(len(CONDITIONS))]

#     print("\nBegin report impression labeling. The progress bar counts the # of batches completed:")
#     print("The batch size is %d" % BATCH_SIZE)
#     with torch.no_grad():
#         for i, data in enumerate(tqdm(ld)):
#             batch = data['imp'] #(batch_size, max_len)
#             batch = batch.to(device)
#             src_len = data['len']
#             batch_size = batch.shape[0]
#             attn_mask = utils.generate_attention_masks(batch, src_len, device)

#             out = model(batch, attn_mask)

#             for j in range(len(out)):
#                 curr_y_pred = out[j].argmax(dim=1) #shape is (batch_size)
#                 y_pred[j].append(curr_y_pred)

#         for j in range(len(y_pred)):
#             y_pred[j] = torch.cat(y_pred[j], dim=0)
             
#     if was_training:
#         model.train()

#     y_pred = [t.tolist() for t in y_pred]
#     return y_pred

# # def save_preds(y_pred, csv_path, out_path):
# #     """Save predictions as out_path/labeled_reports.csv 
# #     @param y_pred (List[List[int]]): list of predictions for each report
# #     @param csv_path (string): path to csv containing reports
# #     @param out_path (string): path to output directory
# #     """
# #     y_pred = np.array(y_pred)
# #     y_pred = y_pred.T
    
# #     df = pd.DataFrame(y_pred, columns=CONDITIONS)
# #     reports = pd.read_csv(csv_path)['Report Impression']

# #     df['Report Impression'] = reports.tolist()
# #     new_cols = ['Report Impression'] + CONDITIONS
# #     df = df[new_cols]

# #     df.replace(0, np.nan, inplace=True) #blank class is NaN
# #     df.replace(3, -1, inplace=True)     #uncertain class is -1
# #     df.replace(2, 0, inplace=True)      #negative class is 0 
    
# #     df.to_csv(os.path.join(out_path, 'labeled_reports.csv'), index=False)
# def save_preds(y_pred, csv_path, out_path):
#     """Save predictions as out_path/labeled_reports.csv.
#     If the input CSV has an 'image_path' column, preserve it in the output.
#     """
#     y_pred = np.array(y_pred).T  # shape: (num_reports, 14)
#     df_labels = pd.DataFrame(y_pred, columns=CONDITIONS)

#     # Read the original CSV so we can keep extra columns if needed
#     src = pd.read_csv(csv_path)

#     # CheXbert labeling logic expects this column name
#     if "Report Impression" not in src.columns:
#         raise ValueError("Input CSV must contain a 'Report Impression' column.")

#     # Start the output with required columns
#     out = pd.DataFrame()
#     # If image_path exists, keep it first
#     if "image_path" in src.columns:
#         out["image_path"] = src["image_path"]

#     # Always keep the report text
#     out["Report Impression"] = src["Report Impression"]

#     # Append the 14 label columns
#     out = pd.concat([out, df_labels], axis=1)

#     # Map class ids to CheXbert convention
#     # 0 -> NaN (blank), 3 -> -1 (uncertain), 2 -> 0 (negative), 1 stays 1 (positive)
#     out.replace(0, np.nan, inplace=True)
#     out.replace(3, -1, inplace=True)
#     out.replace(2, 0, inplace=True)

#     # Save
#     os.makedirs(out_path, exist_ok=True)
#     out.to_csv(os.path.join(out_path, "labeled_reports.csv"), index=False)

# if __name__ == '__main__':
#     parser = argparse.ArgumentParser(description='Label a csv file containing radiology reports')
#     parser.add_argument('-d', '--data', type=str, nargs='?', required=True,
#                         help='path to csv containing reports. The reports should be \
#                               under the \"Report Impression\" column')
#     parser.add_argument('-o', '--output_dir', type=str, nargs='?', required=True,
#                         help='path to intended output folder')
#     parser.add_argument('-c', '--checkpoint', type=str, nargs='?', required=True,
#                         help='path to the pytorch checkpoint')
#     args = parser.parse_args()
#     csv_path = args.data
#     out_path = args.output_dir
#     checkpoint_path = args.checkpoint

#     y_pred = label(checkpoint_path, csv_path)
#     save_preds(y_pred, csv_path, out_path)



import os
import argparse
import torch
import torch.nn as nn
import pandas as pd
import numpy as np
import utils
import tempfile
import shutil
from models.bert_labeler import bert_labeler
from bert_tokenizer import tokenize
from transformers import BertTokenizer
from collections import OrderedDict
from datasets.unlabeled_dataset import UnlabeledDataset
from constants import *
from tqdm import tqdm
from typing import List
from pathlib import Path


# -------- PATHS --------
# -------- PATHS --------
REPO_ROOT = Path(__file__).resolve().parents[1]  # now points to CheXbert/
CHEXBERT_DIR = REPO_ROOT / "src"
CKPT_PATH = CHEXBERT_DIR / "chexbert.pth"

if not CKPT_PATH.exists():
    raise FileNotFoundError(f"[CheXbert] checkpoint not found: {CKPT_PATH}")
else:
    print(f"[CheXbert] Using checkpoint: {CKPT_PATH}")



def collate_fn_no_labels(sample_list):
    tensor_list = [s["imp"] for s in sample_list]
    batched_imp = torch.nn.utils.rnn.pad_sequence(
        tensor_list, batch_first=True, padding_value=PAD_IDX
    )
    len_list = [s["len"] for s in sample_list]
    return {"imp": batched_imp, "len": len_list}


def load_unlabeled_data(csv_path, batch_size=BATCH_SIZE, num_workers=NUM_WORKERS, shuffle=False):
    dset = UnlabeledDataset(csv_path)
    if os.name == "nt":
       num_workers = 0
    return torch.utils.data.DataLoader(
        dset, batch_size=batch_size, shuffle=shuffle,
        num_workers=num_workers, collate_fn=collate_fn_no_labels
    )


def label(checkpoint_path, csv_path):
    ld = load_unlabeled_data(csv_path)
    model = bert_labeler()
    device = torch.device("cuda:0" if torch.cuda.is_available() else "cpu")

    if torch.cuda.device_count() > 0:
        model = nn.DataParallel(model).to(device)
        checkpoint = torch.load(checkpoint_path)
        model.load_state_dict(checkpoint["model_state_dict"])
    else:
        checkpoint = torch.load(checkpoint_path, map_location="cpu")
        new_state_dict = OrderedDict()
        for k, v in checkpoint["model_state_dict"].items():
            name = k[7:] if k.startswith("module.") else k
            new_state_dict[name] = v
        model.load_state_dict(new_state_dict)

    model.eval()
    y_pred = [[] for _ in range(len(CONDITIONS))]

    with torch.no_grad():
        for data in tqdm(ld):
            batch = data["imp"].to(device)
            src_len = data["len"]
            attn_mask = utils.generate_attention_masks(batch, src_len, device)
            out = model(batch, attn_mask)
            for j in range(len(out)):
                curr_y_pred = out[j].argmax(dim=1)
                y_pred[j].append(curr_y_pred)

        for j in range(len(y_pred)):
            y_pred[j] = torch.cat(y_pred[j], dim=0)

    return [t.tolist() for t in y_pred]


def save_preds(y_pred, csv_path, out_path):
    y_pred = np.array(y_pred).T
    df_labels = pd.DataFrame(y_pred, columns=CONDITIONS)
    src = pd.read_csv(csv_path)

    if "Report Impression" not in src.columns:
        raise ValueError("Input CSV must contain a 'Report Impression' column.")

    out = pd.DataFrame()
    if "image_path" in src.columns:
        out["image_path"] = src["image_path"]

    out["Report Impression"] = src["Report Impression"]
    out = pd.concat([out, df_labels], axis=1)

    out.replace(0, np.nan, inplace=True)
    out.replace(3, -1, inplace=True)
    out.replace(2, 0, inplace=True)

    os.makedirs(out_path, exist_ok=True)
    out.to_csv(os.path.join(out_path, "labeled_reports.csv"), index=False)


def run_chexbert_on_text_direct(impression: str, checkpoint: Path = None) -> list[str]:
    """Run CheXbert directly on a single impression string. Returns positives and uncertain."""
    if checkpoint is None:
        checkpoint = CKPT_PATH
    if not checkpoint.exists():
        print(f"[CheXbert] checkpoint not found: {checkpoint}")
        return []

    tmp = Path(tempfile.mkdtemp())
    try:
        csv_in = tmp / "input.csv"
        csv_in.write_text("Report Impression\n" + impression.replace("\n", " ") + "\n", encoding="utf-8")

        # run model
        print(f"[CheXbert] running label() on: {csv_in}")
        y_pred = label(str(checkpoint), str(csv_in))

        # save predictions
        save_preds(y_pred, str(csv_in), str(tmp))

        labeled_csv = tmp / "labeled_reports.csv"
        if not labeled_csv.exists():
            print("[CheXbert] ERROR: labeled_reports.csv not produced")
            return []

        df = pd.read_csv(labeled_csv)
        if df.empty:
            print("[CheXbert] WARNING: labeled_reports.csv is empty")
            return []

        labels = []
        for col in df.columns:
            if col in ("Report Impression", "image_path"):
                continue
            val = df.iloc[0][col]
            if pd.notna(val):
                try:
                    ival = int(val)
                    if ival == 1:
                        labels.append(col)  # positive
                    elif ival == -1:
                        labels.append(f"{col} (uncertain)")  # uncertain
                    # if 0, skip
                except Exception:
                    continue

        print(f"[CheXbert] extracted labels: {labels}")
        return labels

    except Exception as e:
        print("[CheXbert error]", e)
        return []
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

# Example usage:
# impression = "There is a right lower lobe pneumonia. The heart size is normal."
# labels = run_chexbert_on_text_direct(impression)  