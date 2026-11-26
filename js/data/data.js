


class Movimiento {
    constructor(id, tipo, monto, fecha, descripcion) {
        this.id = id;
        this.tipo = tipo;
        this.monto = monto;
        this.fecha = fecha;
        this.descripcion = descripcion;
    }
}


const RUTA_DATOS = "./data/data.json";
const URL_COTIZACION = "https://dolarapi.com/v1/dolares/oficial";
const CLAVE_STORAGE = "movimientos";


const movimientos = [];
const servicios = [];
let saldoInicial = 0;
let proximoId = 1;