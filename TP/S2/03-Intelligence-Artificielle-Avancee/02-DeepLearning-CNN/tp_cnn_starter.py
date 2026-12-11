"""
TP Pratique — Deep Learning : MLP (TP5 MNIST) & CNN (TP6 CIFAR-10)
Références : 4GI-ehei/S2/Intelligence artificielle/cours/DL partie 1.pdf, CNN (1).pdf & TP/TP5 (1).pdf
"""


def mlp_param_count(input_dim: int, hidden_units: int) -> int:
    """TODO 1 : Calculer le nombre de paramètres d'une couche Dense (poids + biais)"""
    return input_dim * hidden_units + hidden_units


def build_cnn_blueprint() -> list[str]:
    """TODO 2 : Compléter l'architecture CNN séquentielle pour images 32x32x3 (10 classes)"""
    layers_plan = [
        "Conv2D(32, kernel=(3,3), activation='relu', padding='same', input_shape=(32,32,3))",
        "MaxPooling2D(pool_size=(2,2))",
        # TODO : Ajouter un 2ème bloc Conv2D(64, (3,3)) + MaxPooling2D(2,2) + Flatten + Dense + Softmax(10)
    ]
    return layers_plan


if __name__ == "__main__":
    print("Paramètres 1ère couche MLP sur image 224x224x3 (1000 neurones):", mlp_param_count(224 * 224 * 3, 1000))
    print("Plan CNN:", build_cnn_blueprint())
