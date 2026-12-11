using Microsoft.AspNetCore.Mvc;

namespace Ehei.WebApi.Controllers;

// DTO d'ajout (SRP : séparé de l'entité Product)
public record ProductAddDto(string Libelle, decimal Prix, int Qte);

[ApiController]
[Route("api/[controller]")]
public class ProductsController : ControllerBase
{
    // TODO 1 : Injecter un repository IProductRepository par constructeur

    [HttpGet]
    public IActionResult Index()
    {
        // TODO 2 : Récupérer tous les produits ; retourner NotFound() si vide, sinon Ok(produits)
        throw new NotImplementedException();
    }

    [HttpGet("{id:guid}")]
    public IActionResult GetById(Guid id)
    {
        // TODO 3 : Chercher par ID ; retourner Ok(p) ou NotFound()
        throw new NotImplementedException();
    }

    [HttpPost]
    public IActionResult Add([FromBody] ProductAddDto dto)
    {
        // TODO 4 :
        // - Si !ModelState.IsValid -> UnprocessableEntity(ModelState) [422]
        // - Si Libelle existe déjà -> Conflict("Libelle existant") [409]
        // - Sinon ajouter et retourner CreatedAtAction(nameof(GetById), new { id = ... }, created) [201]
        throw new NotImplementedException();
    }

    [HttpPut("{id:guid}")]
    public IActionResult Update(Guid id, [FromBody] ProductAddDto dto)
    {
        // TODO 5 : Retourner NotFound() si inexistant, Conflict() si libellé dupliqué, sinon NoContent() [204]
        throw new NotImplementedException();
    }

    [HttpDelete("{id:guid}")]
    public IActionResult Delete(Guid id)
    {
        // TODO 6 : Retourner NotFound() si inexistant, sinon supprimer et retourner NoContent() [204]
        throw new NotImplementedException();
    }
}
