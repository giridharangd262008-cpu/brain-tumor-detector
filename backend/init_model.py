import os
import torch
import torchvision.models as models
import torch.nn as nn

def init_weights():
    print("Initializing ResNet18 model for brain tumor detection...")
    try:
        # Try downloading pre-trained weights (weights parameter is newer, fallback to pretrained if older torchvision)
        try:
            model = models.resnet18(weights=models.ResNet18_Weights.DEFAULT)
        except AttributeError:
            model = models.resnet18(pretrained=True)
        print("Pre-trained ResNet18 weights downloaded successfully.")
    except Exception as e:
        print(f"Could not download pre-trained weights ({e}). Initializing with random weights.")
        try:
            model = models.resnet18(weights=None)
        except AttributeError:
            model = models.resnet18(pretrained=False)
        
    num_features = model.fc.in_features
    model.fc = nn.Linear(num_features, 4)
    
    # Save the model state dictionary
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    os.makedirs(backend_dir, exist_ok=True)
    save_path = os.path.join(backend_dir, "brain_tumor_resnet18.pth")
    
    torch.save(model.state_dict(), save_path)
    print(f"Baseline model weights successfully saved to: {save_path}")

if __name__ == "__main__":
    init_weights()
