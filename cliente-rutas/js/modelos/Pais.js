class Pais {
    constructor(json) {
        this.id = json ? json.id || 0 : 0;
        this.nombre = json ? json.nombre : "";
        // la API del profesor lo envía como "codigoalfa2"
        this.codigoAlfa2 = json ? (json.codigoalfa2 || json.codigoAlfa2) : "";
    }
}
